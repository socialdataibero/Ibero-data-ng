import { Button } from 'sectei-library';
import { PageHeader, type Crumb } from '../shared/page-header/PageHeader';
import { PasswordField } from '../profile/ProfileForm';
import { useUserCreate } from './useUserCreate';
import '../dataset-create/dataset-create.css';
import '../profile/profile-form.css';
import './user-create.css';

const CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Usuarios', href: '/users' },
  { label: 'Nuevo usuario' },
];

export function UserCreate() {
  const { saving, error, submit, fields, passwordField, fieldErrors } = useUserCreate();

  return (
    <div className="c-dataset-create c-user-create">
      <PageHeader
        title="Nuevo usuario"
        intro="Crea una cuenta con una contraseña temporal. Entrégasela a la persona: al entrar por primera vez tendrá que elegir la suya."
        crumbs={CRUMBS}
      />

      <div className="container width-fixed c-dataset-create__body">
        <form className="c-dataset-create__form c-user-create__form" onSubmit={submit} noValidate>
          <fieldset className="c-dataset-create__section">
            <legend className="c-dataset-create__legend">Datos de la cuenta</legend>

            <div className="c-dataset-create__field">
              <label htmlFor="user-name">Nombre completo *</label>
              <input
                id="user-name"
                type="text"
                autoComplete="off"
                value={fields.fullName}
                onChange={(e) => fields.setFullName(e.target.value)}
                name="fullName"
                placeholder="ej. María López Hernández"
                aria-required="true"
                aria-invalid={!!fieldErrors.fullName}
                aria-describedby={fieldErrors.fullName ? 'user-name-error' : undefined}
              />
              {fieldErrors.fullName ? (
                <p id="user-name-error" className="c-dataset-create__error" role="alert">
                  {fieldErrors.fullName}
                </p>
              ) : null}
            </div>

            <div className="c-dataset-create__field">
              <label htmlFor="user-email">Correo electrónico *</label>
              <input
                id="user-email"
                type="email"
                autoComplete="off"
                value={fields.email}
                onChange={(e) => fields.setEmail(e.target.value)}
                name="email"
                placeholder="ej. persona@ibero.mx"
                aria-required="true"
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'user-email-error' : 'user-email-help'}
              />
              {fieldErrors.email ? (
                <p id="user-email-error" className="c-dataset-create__error" role="alert">
                  {fieldErrors.email}
                </p>
              ) : (
                <p id="user-email-help" className="form-help">
                  Con este correo entrará a la plataforma. Para darle acceso a una organización,
                  agrégala después desde los miembros de esa organización.
                </p>
              )}
            </div>

            <PasswordField
              id="user-password"
              label="Contraseña temporal *"
              hint="Al menos 10 caracteres, con una letra y un número."
              autoComplete="new-password"
              {...passwordField}
            />
          </fieldset>

          {error ? (
            <p className="c-dataset-create__error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="c-dataset-create__footer">
            <div className="c-dataset-create__actions">
              <Button type="button" variant="secondary" href="/users">
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={saving} icon="pictogram-add">
                {saving ? 'Creando…' : 'Crear cuenta'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
