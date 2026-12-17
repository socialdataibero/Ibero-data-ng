import { Button } from 'sectei-library';
import { PageHeader, type Crumb } from '../shared/page-header/PageHeader';
import { PasswordField } from '../profile/ProfileForm';
import { useOrganizationCreate } from './useOrganizationCreate';
import '../dataset-create/dataset-create.css';
import '../profile/profile-form.css';
import './organization-create.css';

const CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Organizaciones', href: '/organizations' },
  { label: 'Nueva organización' },
];

export function OrganizationCreate() {
  const { saving, error, fields, admin, fieldErrors, submit } = useOrganizationCreate();

  return (
    <div className="c-dataset-create c-organization-create">
      <PageHeader
        title="Nueva organización"
        intro="Registra una organización para publicar y administrar conjuntos de datos."
        crumbs={CRUMBS}
      />

      <div className="container width-fixed c-dataset-create__body">
        <form className="c-dataset-create__form" onSubmit={submit} noValidate>
          <div className="c-dataset-create__columns">
            <div className="c-dataset-create__column">
              <fieldset className="c-dataset-create__section">
                <legend className="c-dataset-create__legend">Identificación</legend>

                <div className="c-dataset-create__field">
                  <label htmlFor="name">Nombre *</label>
                  <input
                    id="name"
                    type="text"
                    value={fields.name}
                    onChange={(e) => fields.setName(e.target.value)}
                    name="name"
                    placeholder="Ej: Universidad Iberoamericana"
                    aria-invalid={!!fieldErrors.name}
                    aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                  />
                  {fieldErrors.name ? (
                    <p id="name-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>

                <div className="c-dataset-create__field">
                  <label htmlFor="slug">Identificador de la organización *</label>
                  <input
                    id="slug"
                    type="text"
                    value={fields.slug}
                    onChange={(e) => fields.setSlug(e.target.value)}
                    name="slug"
                    placeholder="ej. ibero"
                    aria-invalid={!!fieldErrors.slug}
                    aria-describedby={fieldErrors.slug ? 'slug-error' : 'slug-help'}
                  />
                  {fieldErrors.slug ? (
                    <p id="slug-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.slug}
                    </p>
                  ) : (
                    <p id="slug-help" className="form-help">
                      Nombre corto para reconocer la organización en el sistema. No es una URL: solo
                      minúsculas, números y guiones (ej. universidad-ibero).
                    </p>
                  )}
                </div>

                <div className="c-dataset-create__field">
                  <label htmlFor="description">Descripción</label>
                  <textarea
                    id="description"
                    rows={3}
                    value={fields.description}
                    onChange={(e) => fields.setDescription(e.target.value)}
                    name="description"
                    placeholder="A qué se dedica la organización y qué tipo de datos publica."
                  />
                </div>
              </fieldset>
            </div>

            <div className="c-dataset-create__column">
              <fieldset className="c-dataset-create__section">
                <legend className="c-dataset-create__legend">Primer administrador</legend>

                <div className="c-dataset-create__field">
                  <label htmlFor="admin-email">Correo electrónico *</label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="off"
                    value={admin.email}
                    onChange={(e) => admin.setEmail(e.target.value)}
                    name="adminEmail"
                    placeholder="ej. persona@ibero.mx"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.adminEmail}
                    aria-describedby={
                      fieldErrors.adminEmail ? 'admin-email-error' : 'admin-email-help'
                    }
                  />
                  {fieldErrors.adminEmail ? (
                    <p id="admin-email-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.adminEmail}
                    </p>
                  ) : (
                    <p id="admin-email-help" className="form-help">
                      Quien administrará la organización: gestiona a sus personas y su contenido. Si
                      ya tiene cuenta, se usa esa y no cambia nada de ella.
                      {admin.myEmail ? (
                        <>
                          {' '}Si vas a ser tú,{' '}
                          <button
                            type="button"
                            className="hyperlink c-organization-create__me"
                            onClick={() => admin.setEmail(admin.myEmail)}
                          >
                            usa tu correo
                          </button>
                          .
                        </>
                      ) : null}
                    </p>
                  )}
                </div>

                {admin.needsAccount ? (
                  <>
                    <p className="c-organization-create__new-account" role="status">
                      <strong>{admin.email.trim()}</strong> todavía no tiene cuenta. Escribe su
                      nombre y una contraseña temporal; entrégasela a la persona para que entre y la
                      cambie en su perfil.
                    </p>

                    <div className="c-dataset-create__field">
                      <label htmlFor="admin-name">Nombre completo *</label>
                      <input
                        id="admin-name"
                        type="text"
                        autoComplete="off"
                        value={admin.fullName}
                        onChange={(e) => admin.setFullName(e.target.value)}
                        name="adminName"
                        placeholder="ej. María López Hernández"
                        aria-required="true"
                        aria-invalid={!!fieldErrors.adminName}
                        aria-describedby={fieldErrors.adminName ? 'admin-name-error' : undefined}
                      />
                      {fieldErrors.adminName ? (
                        <p id="admin-name-error" className="c-dataset-create__error" role="alert">
                          {fieldErrors.adminName}
                        </p>
                      ) : null}
                    </div>

                    <PasswordField
                      id="admin-password"
                      label="Contraseña temporal *"
                      hint="Al menos 10 caracteres, con una letra y un número."
                      value={admin.password}
                      onChange={admin.setPassword}
                      visible={admin.showPassword}
                      onToggle={admin.toggleShowPassword}
                      error={fieldErrors.adminPassword}
                    />
                  </>
                ) : null}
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
              <Button type="submit" variant="primary" disabled={saving} icon="pictogram-add">
                {saving
                  ? 'Creando…'
                  : admin.needsAccount
                    ? 'Crear organización y cuenta'
                    : 'Crear organización'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
