import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { datasetsService } from '../../core/services/datasets.service';
import { resourcesService } from '../../core/services/resources.service';
import { analysesService } from '../../core/services/analyses.service';
import { usePublishConfirm } from '../shared/publish-confirm/usePublishConfirm';
import { datasetPublishRequest } from '../shared/publish-confirm/publish-requests';
import { organizationsService } from '../../core/services/organizations.service';
import { useAuth } from '../../core/auth/useAuth';
import { ApiError, errorMessage, fieldErrors, isNotFound } from '../../core/api/http';
import { isValidSlug, isValidUrl, isValidYear, looksLikeUrl } from '../../core/utils/validation';
import type {
  Dataset,
  DatasetVisibility,
  PeriodType,
  Survey,
} from '../../core/models/dataset.model';

function validateTitle(value: string): string {
  return value.trim() ? '' : 'El título es obligatorio.';
}

function validateSlug(value: string): string {
  if (!value.trim()) return 'El identificador del conjunto de datos es obligatorio.';
  if (looksLikeUrl(value)) {
    return 'Esto parece una URL. Si es el enlace a los datos, pégalo en «URL de la fuente original» y aquí escribe un nombre corto (ej. enigh-2024-v1).';
  }
  return isValidSlug(value) ? '' : 'Solo se permiten minúsculas, números y guiones.';
}

function validateYear(value: string): string {
  return !value.trim() || isValidYear(value.trim(), 1990, 2099)
    ? ''
    : 'Ingresa un año válido entre 1990 y 2099.';
}

function validateSourceUrl(value: string): string {
  return !value.trim() || isValidUrl(value.trim())
    ? ''
    : 'Ingresa una URL válida (ej: https://…).';
}

type RevisionSource =
  | { key: string; status: 'ready'; dataset: Dataset }
  | { key: string; status: 'missing' | 'error' };

export function useDatasetCreate() {
  // With :datasetId the same form edits that dataset (SDI-132) instead of creating one.
  const { organizationId = '', datasetId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [checkingOrganization, setCheckingOrganization] = useState(true);
  const [organizationNotFound, setOrganizationNotFound] = useState(false);
  // The server only lets the sysadmin and the organization's ADMIN/EDITOR create datasets; show the form only to them.
  const [cannotCreate, setCannotCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  // Version of the dataset this form was loaded from (optimistic concurrency).
  const [editVersion, setEditVersion] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [revisionSource, setRevisionSource] = useState<RevisionSource | null>(null);
  const [editing, setEditing] = useState<Dataset | null>(null);
  const [datasetNotFound, setDatasetNotFound] = useState(false);
  const revisionOfId = datasetId ? null : searchParams.get('revisionOf');
  const revisionKey = revisionOfId ? `${organizationId}/${revisionOfId}` : null;
  const currentSource = revisionSource?.key === revisionKey ? revisionSource : null;
  const revisionOf = currentSource?.status === 'ready' ? currentSource.dataset : null;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<DatasetVisibility>('PRIVATE');
  const [survey, setSurvey] = useState<Survey | ''>('');
  const [year, setYear] = useState('');
  const [periodType, setPeriodType] = useState<PeriodType | ''>('');
  const [sourceOrg, setSourceOrg] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [licenseId, setLicenseId] = useState('');
  const [changelog, setChangelog] = useState('');

  const [errorTitle, setErrorTitle] = useState('');
  const [errorSlug, setErrorSlug] = useState('');
  const [errorYear, setErrorYear] = useState('');
  const [errorSourceUrl, setErrorSourceUrl] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const publish = usePublishConfirm();
  const [failedSubmissions, setFailedSubmissions] = useState(0);

  useEffect(() => {
    if (!failedSubmissions) return;
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:enabled');
    invalid?.focus({ preventScroll: true });
    invalid?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [failedSubmissions]);

  useEffect(() => {
    let active = true;
    setCheckingOrganization(true);
    setOrganizationNotFound(false);
    setCannotCreate(false);
    const checkRole = currentUser?.isSysadmin
      ? Promise.resolve()
      : organizationsService.myMemberships().then((memberships) => {
          const role = memberships.find((m) => m.organization.id === organizationId)?.role;
          if (active) setCannotCreate(role !== 'ADMIN' && role !== 'EDITOR');
        });
    Promise.all([organizationsService.get(organizationId), checkRole])
      .catch((err: unknown) => {
        if (active && isNotFound(err)) setOrganizationNotFound(true);
      })
      .finally(() => {
        if (active) setCheckingOrganization(false);
      });
    return () => {
      active = false;
    };
  }, [organizationId, currentUser]);

  useEffect(() => {
    if (!revisionOfId || !revisionKey || checkingOrganization || organizationNotFound || cannotCreate) {
      return;
    }
    let active = true;
    datasetsService
      .get(organizationId, revisionOfId)
      .then((original) => {
        if (!active) return;
        setTitle(`${original.title} (revisión)`);
        setRevisionSource({ key: revisionKey, status: 'ready', dataset: original });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setRevisionSource({ key: revisionKey, status: isNotFound(err) ? 'missing' : 'error' });
      });
    return () => {
      active = false;
    };
  }, [organizationId, revisionOfId, revisionKey, checkingOrganization, organizationNotFound, cannotCreate]);

  useEffect(() => {
    setEditing(null);
    setDatasetNotFound(false);
    if (!datasetId) return;
    let active = true;
    datasetsService
      .get(organizationId, datasetId)
      .then((dataset) => {
        setEditVersion(dataset.editVersion);
        if (!active) return;
        setEditing(dataset);
        setTitle(dataset.title);
        setSlug(dataset.slug);
        setDescription(dataset.description ?? '');
        setVisibility(dataset.visibility);
        setSurvey(dataset.survey ?? '');
        setYear(dataset.year != null ? String(dataset.year) : '');
        setPeriodType(dataset.periodType ?? '');
        setSourceOrg(dataset.sourceOrg ?? '');
        setSourceUrl(dataset.sourceUrl ?? '');
        setTagsText(dataset.tags.join(', '));
        setLicenseId(dataset.licenseId ?? '');
        setChangelog(dataset.changelog ?? '');
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (isNotFound(err)) setDatasetNotFound(true);
        else setError(errorMessage(err, 'No se pudo cargar el conjunto de datos.'));
      });
    return () => {
      active = false;
    };
  }, [organizationId, datasetId]);

  const validate = (): boolean => {
    const nextTitleError = validateTitle(title);
    const nextSlugError = datasetId ? '' : validateSlug(slug);
    const nextYearError = validateYear(year);
    const nextSourceUrlError = validateSourceUrl(sourceUrl);
    setErrorTitle(nextTitleError);
    setErrorSlug(nextSlugError);
    setErrorYear(nextYearError);
    setErrorSourceUrl(nextSourceUrlError);
    return !nextTitleError && !nextSlugError && !nextYearError && !nextSourceUrlError;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || (revisionOfId && !revisionOf)) return;
    setErrorTitle('');
    setErrorSlug('');
    setErrorYear('');
    setErrorSourceUrl('');
    setError(null);

    if (!validate()) {
      setFailedSubmissions((count) => count + 1);
      return;
    }

    // Pasar a público pide confirmación con lo que quedará a la vista; seguir público o privado, no.
    if (visibility === 'PUBLIC' && editing?.visibility !== 'PUBLIC') {
      setSaving(true);
      const contents = datasetId
        ? await Promise.all([
            resourcesService.list(organizationId, datasetId),
            analysesService.list(organizationId, datasetId),
          ])
            .then(([resources, analyses]) => ({ resources, analyses }))
            .catch(() => null)
        : null;
      setSaving(false);
      const confirmed = await publish.ask(
        datasetPublishRequest(title.trim() || 'el conjunto de datos', contents, !datasetId),
      );
      if (!confirmed) return;
    }

    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      if (datasetId) {
        await datasetsService.update(organizationId, datasetId, {
          title,
          description: description || null,
          visibility,
          survey: survey || null,
          year: year ? Number(year) : null,
          periodType: periodType || null,
          sourceOrg: sourceOrg || null,
          sourceUrl: sourceUrl || null,
          tags,
          licenseId: licenseId || null,
          changelog: changelog || null,
        }, editVersion);
        navigate(`/organizations/${organizationId}/datasets/${datasetId}`);
        return;
      }

      const dataset = await datasetsService.create(organizationId, {
        title,
        slug,
        description: description || undefined,
        visibility,
        survey: survey || undefined,
        year: year ? Number(year) : undefined,
        periodType: periodType || undefined,
        sourceOrg: sourceOrg || undefined,
        sourceUrl: sourceUrl || undefined,
        tags: tags.length > 0 ? tags : undefined,
        licenseId: licenseId || undefined,
        revisionOfId: revisionOf?.id,
        changelog: changelog || undefined,
      });
      navigate(`/organizations/${organizationId}/datasets/${dataset.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.body?.code === 'organization_not_found') {
        setOrganizationNotFound(true);
        return;
      }
      const matched = fieldErrors(err, ['title', 'slug', 'year', 'sourceUrl']);
      if (matched.title) setErrorTitle(matched.title);
      if (matched.slug) setErrorSlug(matched.slug);
      if (matched.year) setErrorYear(matched.year);
      if (matched.sourceUrl) setErrorSourceUrl(matched.sourceUrl);

      if (Object.keys(matched).length > 0) {
        setFailedSubmissions((count) => count + 1);
      } else if (errorMessage(err, '').toLowerCase().includes('slug')) {
        setErrorSlug('Ese identificador ya está en uso; prueba con otro.');
        setFailedSubmissions((count) => count + 1);
      } else {
        setError(
          errorMessage(
            err,
            datasetId
              ? 'No se pudieron guardar los cambios.'
              : 'No se pudo crear el conjunto de datos.',
          ),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    formRef,
    publishDialog: publish.dialog,
    organizationId,
    checkingOrganization,
    organizationNotFound,
    cannotCreate,
    editing,
    isEditing: Boolean(datasetId),
    datasetNotFound,
    saving,
    error,
    revisionOf,
    isRevision: Boolean(revisionOfId),
    loadingRevisionSource: Boolean(revisionOfId && !cannotCreate && !currentSource),
    revisionSourceMissing: currentSource?.status === 'missing',
    revisionSourceError: currentSource?.status === 'error',
    fields: {
      title,
      setTitle: (value: string) => {
        setTitle(value);
        setErrorTitle(validateTitle(value));
      },
      slug,
      setSlug: (value: string) => {
        setSlug(value);
        setErrorSlug(validateSlug(value));
      },
      description,
      setDescription,
      visibility,
      setVisibility,
      survey,
      setSurvey,
      year,
      setYear: (value: string) => {
        setYear(value);
        setErrorYear(validateYear(value));
      },
      periodType,
      setPeriodType,
      sourceOrg,
      setSourceOrg,
      sourceUrl,
      setSourceUrl: (value: string) => {
        setSourceUrl(value);
        setErrorSourceUrl(validateSourceUrl(value));
      },
      tagsText,
      setTagsText,
      licenseId,
      setLicenseId,
      changelog,
      setChangelog,
    },
    fieldErrors: {
      title: errorTitle,
      slug: errorSlug,
      year: errorYear,
      sourceUrl: errorSourceUrl,
    },
    submit,
  };
}
