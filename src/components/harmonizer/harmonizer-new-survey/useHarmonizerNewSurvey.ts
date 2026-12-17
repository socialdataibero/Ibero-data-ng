import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { ApiError, errorMessage, fieldErrors } from '../../../core/api/http';
import type { Crumb } from '../../shared/page-header/PageHeader';
import type { SurveySavedState } from '../harmonizer-home/SurveySavedNotice';

const BASE_CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Armonizador', href: '/harmonizer' },
];

export function useHarmonizerNewSurvey() {
  const navigate = useNavigate();
  const { surveyId } = useParams();
  const isEdit = !!surveyId;
  const access = useHarmonizerAccess({ surveyId, loadOrganizations: true });
  const [organizationId, setOrganizationId] = useState('');
  const canSubmit =
    !access.loading &&
    !access.error &&
    (isEdit
      ? access.canEdit
      : access.editableOrganizations.some((organization) => organization.id === organizationId));
  // A survey without organization is only visible to the sysadmin, who may give it one here.
  const canAssignOrganization = isEdit && access.canEdit && access.survey?.organizationId === null;
  const [surveyName, setSurveyName] = useState('');
  const [surveyDescription, setSurveyDescription] = useState('');
  const [surveyShortName, setSurveyShortName] = useState('');
  const loading = access.loading;
  const loadError = access.error;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorName, setErrorName] = useState('');
  const [errorOrganization, setErrorOrganization] = useState('');

  const crumbs = useMemo<Crumb[]>(
    () => [...BASE_CRUMBS, { label: isEdit ? 'Editar encuesta' : 'Nueva encuesta' }],
    [isEdit],
  );

  useEffect(() => {
    if (!access.survey) return;
    setSurveyName(access.survey.name);
    setSurveyDescription(access.survey.description ?? '');
    setSurveyShortName(access.survey.shortName ?? '');
  }, [access.survey]);

  const submit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      if (saving || (isEdit && !canSubmit)) return;
      setErrorName('');
      setErrorOrganization('');
      setError(null);

      // Validate on submit (the button stays enabled) and send focus to the first field to fix.
      const invalid: string[] = [];
      const name = surveyName.trim();
      if (!name) {
        setErrorName('El nombre de la encuesta es obligatorio.');
        invalid.push('survey-name');
      } else if (name.length < 2) {
        setErrorName('El nombre debe tener al menos 2 caracteres.');
        invalid.push('survey-name');
      }
      if (!isEdit && !organizationId) {
        setErrorOrganization('Elige la organización de la encuesta.');
        invalid.push('survey-organization');
      }
      if (invalid.length > 0) {
        document.getElementById(invalid[0])?.focus();
        return;
      }
      if (!canSubmit) return;

      setSaving(true);

      void (async () => {
        try {
          let saved: SurveySavedState['surveySaved'];
          if (surveyId) {
            await harmonizerService.updateSurvey(surveyId, {
              name,
              description: surveyDescription.trim(),
              shortName: surveyShortName.trim(),
              ...(canAssignOrganization && organizationId ? { organizationId } : {}),
            });
            saved = { id: surveyId, name, created: false };
          } else {
            const created = await harmonizerService.createSurvey(
              name,
              organizationId,
              surveyDescription.trim() || undefined,
              surveyShortName.trim() || undefined,
            );
            setSurveyName('');
            setSurveyDescription('');
            setSurveyShortName('');
            saved = { id: created.id, name: created.name, created: true };
          }
          const state: SurveySavedState = { surveySaved: saved };
          void navigate('/harmonizer', { state });
        } catch (err) {
          if (err instanceof ApiError && err.body?.code === 'survey_name_taken') {
            setErrorName('Ya existe una encuesta con ese nombre.');
            return;
          }
          const matched = fieldErrors(err, ['name']);
          if (matched.name) {
            setErrorName(matched.name);
          } else {
            setError(
              errorMessage(
                err,
                surveyId ? 'No se pudo guardar la encuesta.' : 'No se pudo crear la encuesta.',
              ),
            );
          }
        } finally {
          setSaving(false);
        }
      })();
    },
    [
      surveyId,
      isEdit,
      surveyName,
      surveyDescription,
      surveyShortName,
      organizationId,
      canSubmit,
      canAssignOrganization,
      saving,
      navigate,
    ],
  );

  return {
    isEdit,
    canSubmit,
    canAssignOrganization,
    organizationId,
    setOrganizationId,
    organizations: access.editableOrganizations,
    crumbs,
    surveyName,
    setSurveyName,
    surveyDescription,
    setSurveyDescription,
    surveyShortName,
    setSurveyShortName,
    loading,
    loadError,
    surveyNotFound: access.surveyNotFound,
    saving,
    error,
    errorName,
    errorOrganization,
    submit,
  };
}
