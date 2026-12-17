import { Button } from 'sectei-library';
import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { SurveyNotFound } from '../../shared/survey-not-found/SurveyNotFound';
import { useHarmonizerNewSurvey } from './useHarmonizerNewSurvey';
import { HarmonizerNewSurveySkeleton } from './HarmonizerNewSurveySkeleton';
import '../../dataset-create/dataset-create.css';

export function HarmonizerNewSurvey() {
  const {
    isEdit,
    canSubmit,
    canAssignOrganization,
    organizationId,
    setOrganizationId,
    organizations,
    crumbs,
    surveyName,
    setSurveyName,
    surveyDescription,
    setSurveyDescription,
    surveyShortName,
    setSurveyShortName,
    loading,
    loadError,
    surveyNotFound,
    saving,
    error,
    errorName,
    errorOrganization,
    submit,
  } = useHarmonizerNewSurvey();

  const listHref = useHarmonizerListHref();
  const readOnly = isEdit && !canSubmit;

  const submitLabel = isEdit
    ? saving
      ? 'Guardando…'
      : 'Guardar cambios'
    : saving
      ? 'Creando…'
      : 'Crear encuesta';

  if (loading) return <HarmonizerNewSurveySkeleton />;
  if (surveyNotFound) return <SurveyNotFound />;

  return (
    <div className="c-dataset-create">
      <PageHeader
        title={isEdit ? 'Editar encuesta' : 'Nueva encuesta'}
        intro={
          !isEdit ? (
            'Crea una encuesta para agrupar ediciones (CSV o DBF) y armonizar sus variables.'
          ) : readOnly && !loadError ? (
            <p role="status">Solo lectura. No tienes permiso para modificar esta encuesta.</p>
          ) : (
            'Cambia el nombre, la descripción o el nombre corto de la encuesta. Sus ediciones y mapeos no se modifican.'
          )
        }
        crumbs={crumbs}
      />

      {loadError ? (
        <div className="container width-fixed c-dataset-create__body">
          <p className="c-dataset-create__error" role="alert">
            {loadError}
          </p>
        </div>
      ) : !isEdit && organizations.length === 0 ? (
        // Say it before the form, not after someone has filled it in.
        <div className="container width-fixed c-dataset-create__body">
          <p role="status">
            Para crear encuestas necesitas el rol de Administrador o Editor en alguna organización.
            Pídeselo a quien la administra.
          </p>
        </div>
      ) : (
        <div className="container width-fixed c-dataset-create__body">
          <form className="c-dataset-create__form" onSubmit={submit} aria-busy={saving} noValidate>
            <div className="c-dataset-create__columns">
              <div className="c-dataset-create__column">
                <fieldset className="c-dataset-create__section" disabled={saving || readOnly}>
                  <legend className="c-dataset-create__legend">Identificación</legend>

                  <div className="c-dataset-create__field">
                    <label htmlFor="survey-name">Nombre *</label>
                    <input
                      id="survey-name"
                      type="text"
                      value={surveyName}
                      onChange={(e) => setSurveyName(e.target.value)}
                      name="surveyName"
                      placeholder="Ej: Socioeconómica"
                      aria-required="true"
                      aria-invalid={!!errorName}
                      aria-describedby={errorName ? 'survey-name-error' : undefined}
                    />
                    {errorName ? (
                      <p id="survey-name-error" className="c-dataset-create__error" role="alert">
                        {errorName}
                      </p>
                    ) : null}
                  </div>

                  <div className="c-dataset-create__field">
                    <label htmlFor="survey-description">Descripción</label>
                    <textarea
                      id="survey-description"
                      rows={3}
                      value={surveyDescription}
                      onChange={(e) => setSurveyDescription(e.target.value)}
                      name="surveyDescription"
                      placeholder="Qué mide la encuesta, a quién se aplica y cada cuánto se levanta."
                    />
                  </div>
                </fieldset>
              </div>

              <div className="c-dataset-create__column">
                {!isEdit || canAssignOrganization ? (
                  <fieldset className="c-dataset-create__section" disabled={saving}>
                    <legend className="c-dataset-create__legend">Organización</legend>

                    <div className="c-dataset-create__field">
                      <label htmlFor="survey-organization">
                        {isEdit ? 'Organización' : 'Organización *'}
                      </label>
                      <select
                        id="survey-organization"
                        name="organizationId"
                        value={organizationId}
                        onChange={(event) => setOrganizationId(event.target.value)}
                        aria-required={!isEdit}
                        aria-invalid={!!errorOrganization}
                        aria-describedby={
                          errorOrganization
                            ? 'survey-organization-error'
                            : isEdit
                              ? 'survey-organization-help'
                              : undefined
                        }
                      >
                        <option value="">
                          {isEdit ? '— Sin organización —' : '— Selecciona —'}
                        </option>
                        {organizations.map((organization) => (
                          <option key={organization.id} value={organization.id}>
                            {organization.name}
                          </option>
                        ))}
                      </select>
                      {isEdit ? (
                        <p id="survey-organization-help" className="form-help">
                          Hoy solo el administrador del sistema ve esta encuesta. Si eliges una
                          organización, sus miembros podrán verla y después no podrás cambiarla por
                          otra.
                        </p>
                      ) : null}
                      {errorOrganization ? (
                        <p
                          id="survey-organization-error"
                          className="c-dataset-create__error"
                          role="alert"
                        >
                          {errorOrganization}
                        </p>
                      ) : null}
                    </div>
                  </fieldset>
                ) : null}

                <fieldset className="c-dataset-create__section" disabled={saving || readOnly}>
                  <legend className="c-dataset-create__legend">Fuente</legend>

                  <div className="c-dataset-create__field">
                    <label htmlFor="survey-short-name">Nombre corto de la fuente</label>
                    <input
                      id="survey-short-name"
                      type="text"
                      value={surveyShortName}
                      onChange={(e) => setSurveyShortName(e.target.value)}
                      name="surveyShortName"
                      placeholder="Ej: Censo 2000"
                      aria-describedby="survey-short-name-help"
                    />
                    <p id="survey-short-name-help" className="form-help">
                      Aparece en las notas y los resultados de los análisis. Vacío, se usa el nombre
                      de la encuesta.
                    </p>
                  </div>
                </fieldset>
              </div>
            </div>

            {error ? (
              <p className="c-dataset-create__error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="c-dataset-create__footer">
              <div className="c-dataset-create__actions">
                <Button type="button" variant="secondary" href={listHref}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  icon={isEdit ? undefined : 'pictogram-add'}
                  disabled={saving || readOnly}
                >
                  {submitLabel}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
