import { Button } from 'sectei-library';
import { PasswordField } from '../profile/ProfileForm';
import { ORG_ROLE_LABEL, type OrgRole } from '../../core/models/user.model';
import type { useOrganizationMembers } from './useOrganizationMembers';
import '../profile/profile-form.css';

export const ROLE_OPTIONS: OrgRole[] = ['MEMBER', 'EDITOR', 'ADMIN'];

/** Qué puede hacer cada rol, para elegir sin tener que adivinar. */
export const ROLE_HELP =
  'Miembro: ve el contenido privado de la organización. Editor: además crea y edita conjuntos de datos, análisis y encuestas. Administrador: además borra contenido y gestiona a las personas.';

type AddState = ReturnType<typeof useOrganizationMembers>['add'];

function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="profile-form__error" role="alert">
      {text}
    </p>
  ) : null;
}

/** Panel para agregar a una persona por su correo; crea su cuenta si todavía no tiene. */
export function AddMemberForm({ add }: { add: AddState }) {
  const errors = add.fieldErrors;
  return (
    <section className="c-organization-detail__panel" aria-labelledby="add-member-title">
      <header className="c-organization-detail__panel-heading">
        <h3 id="add-member-title" className="c-organization-detail__panel-title">
          Agregar persona
        </h3>
      </header>
      <form
        className="c-organization-detail__panel-body"
        onSubmit={add.submit}
        noValidate
        aria-busy={add.adding}
      >
        <p className="c-organization-detail__panel-intro text-color-secondary">
          Si la persona ya tiene cuenta en Ibero Data, se agrega con ella y no cambia nada de su
          cuenta. Si no tiene, te pediremos su nombre y una contraseña temporal.
        </p>
        <fieldset className="c-organization-detail__fields" disabled={add.adding}>
          <legend className="a11y-sr-only">Datos de la persona</legend>
          <div className="profile-form__field">
            <label htmlFor="member-email">
              Correo electrónico
              <span className="form-required">(Obligatorio)</span>
            </label>
            <input
              id="member-email"
              type="email"
              autoComplete="off"
              placeholder="ej. persona@ibero.mx"
              value={add.email}
              onChange={(event) => add.setEmail(event.target.value)}
              aria-required="true"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'member-email-error' : undefined}
            />
            <FieldError id="member-email-error" text={errors.email} />
          </div>

          <div className="profile-form__field">
            <label htmlFor="member-role">Rol</label>
            <select
              id="member-role"
              value={add.role}
              onChange={(event) => add.setRole(event.target.value as OrgRole)}
              aria-describedby="member-role-help"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ORG_ROLE_LABEL[option]}
                </option>
              ))}
            </select>
            <p id="member-role-help" className="form-help">
              {ROLE_HELP}
            </p>
          </div>
        </fieldset>

        {add.needsAccount ? (
          <fieldset className="c-organization-detail__fields" disabled={add.adding}>
            <legend className="c-organization-detail__fields-title">Cuenta nueva</legend>
            <p className="c-organization-detail__panel-intro" role="status">
              <strong>{add.email.trim()}</strong> todavía no tiene cuenta. Escribe su nombre y una
              contraseña temporal; entrégasela a la persona para que entre y la cambie en su perfil.
            </p>
            <div className="profile-form__field">
              <label htmlFor="member-fullName">
                Nombre completo
                <span className="form-required">(Obligatorio)</span>
              </label>
              <input
                id="member-fullName"
                type="text"
                autoComplete="off"
                placeholder="ej. María López Hernández"
                value={add.fullName}
                onChange={(event) => add.setFullName(event.target.value)}
                aria-required="true"
                aria-invalid={!!errors.fullName}
                aria-describedby={errors.fullName ? 'member-fullName-error' : undefined}
              />
              <FieldError id="member-fullName-error" text={errors.fullName} />
            </div>
            <PasswordField
              id="member-password"
              label={
                <>
                  Contraseña temporal
                  <span className="form-required">(Obligatoria)</span>
                </>
              }
              hint="Al menos 10 caracteres, con una letra y un número."
              value={add.password}
              onChange={add.setPassword}
              visible={add.showPassword}
              onToggle={add.toggleShowPassword}
              error={errors.password}
            />
          </fieldset>
        ) : null}

        {add.error ? (
          <p className="profile-form__error" role="alert">
            {add.error}
          </p>
        ) : null}

        <div className="c-organization-detail__panel-actions">
          <Button type="button" variant="secondary" onClick={add.closeAdd} disabled={add.adding}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" icon="pictogram-add" disabled={add.adding}>
            {add.adding ? 'Agregando…' : add.needsAccount ? 'Crear cuenta y agregar' : 'Agregar'}
          </Button>
        </div>
      </form>
    </section>
  );
}
