import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from 'sectei-library';
import { useAuth } from '../../core/auth/useAuth';
import { useDocumentTitle } from '../../core/hooks/useDocumentTitle';
import { useChoosePassword } from './useChoosePassword';
import '../login/login.css';
import './choose-password.css';

/** «Elige tu contraseña»: la única pantalla para quien entró con una contraseña temporal. */
export function ChoosePassword() {
  const { currentUser } = useAuth();
  const { destination, ids, fields, errors, general, saving, submit, leave } = useChoosePassword();
  useDocumentTitle('Elige tu contraseña');

  // Quien ya eligió la suya (o acaba de hacerlo) sigue a donde iba.
  if (currentUser && !currentUser.mustChangePassword) return <Navigate to={destination} replace />;

  return (
    <div className="c-login c-choose-password">
      <main className="c-login__page">
        <div className="c-login__card">
          <div className="c-login__logo">
            <img
              className="c-login__logo-img"
              src="/assets/logo-cdmx-2024.svg"
              alt="Ciudad de México. Capital de la Transformación."
              width="140"
              height="32"
            />
          </div>

          <p className="c-login__brand">Ibero Data MX</p>
          <h1 className="c-login__title">Elige tu contraseña</h1>
          <p className="c-choose-password__intro">
            {currentUser ? <strong>{currentUser.email}</strong> : 'Tu cuenta'} tiene una contraseña
            temporal que escribió otra persona. Antes de seguir, elige una que solo tú conozcas.
          </p>

          <form onSubmit={submit} className="c-login__form" aria-busy={saving} noValidate>
            <PasswordInput
              id={ids.current}
              label="Contraseña temporal"
              autoComplete="current-password"
              value={fields.current}
              onChange={fields.setCurrent}
              error={errors.current}
            />
            <PasswordInput
              id={ids.next}
              label="Nueva contraseña"
              hint="Al menos 10 caracteres, con una letra y un número, distinta de la temporal."
              autoComplete="new-password"
              value={fields.next}
              onChange={fields.setNext}
              error={errors.next}
            />
            <PasswordInput
              id={ids.confirm}
              label="Confirma la nueva contraseña"
              autoComplete="new-password"
              value={fields.confirm}
              onChange={fields.setConfirm}
              error={errors.confirm}
            />

            {general ? (
              <p className="c-login__error c-login__error--general" role="alert">
                {general}
              </p>
            ) : null}

            <div className="c-login__actions">
              <Button type="submit" variant="primary" disabled={saving} className="c-login__submit">
                {saving ? 'Guardando…' : 'Guardar y entrar'}
              </Button>
            </div>
            <div className="c-choose-password__leave">
              <Button type="button" variant="bare-secondary" size="small" onClick={leave}>
                Salir
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

function PasswordInput({
  id,
  label,
  hint,
  autoComplete,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  hint?: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div className="c-login__field">
      <label htmlFor={id}>{label}</label>
      <div className="c-login__password">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
        />
        <Button
          type="button"
          variant="bare-secondary"
          size="small"
          iconOnly
          icon={visible ? 'pictogram-eye-hide' : 'pictogram-eye-view'}
          className="c-login__password-toggle"
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible((shown) => !shown)}
        />
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="form-help m-0">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="c-login__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
