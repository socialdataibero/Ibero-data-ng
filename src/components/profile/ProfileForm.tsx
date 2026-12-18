import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from 'sectei-library';
import { ApiError, errorMessage, fieldErrors } from '../../core/api/http';
import { initialPasswordProblem } from '../../core/utils/validation';
import './profile-form.css';

export interface ProfileFormSubmitData {
  fullName: string;
  previousPassword: string;
  password: string;
}

export interface ProfileFormProps {
  fullName: string;
  email: string;
  onUpdate: (data: ProfileFormSubmitData) => Promise<void>;
  className?: string;
}

/** Campo de contraseña con botón para mostrarla. También lo usa el alta de personas en una organización. */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  error,
  hint,
  autoComplete = 'new-password',
}: {
  id: string;
  label: ReactNode;
  hint?: string;
  autoComplete?: 'current-password' | 'new-password';
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  error?: string;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ');
  return (
    <div className="profile-form__field">
      <label htmlFor={id}>{label}</label>
      <div className="profile-form__password">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
        />
        <Button
          type="button"
          variant="bare-secondary"
          size="small"
          iconOnly
          icon={visible ? 'pictogram-eye-hide' : 'pictogram-eye-view'}
          className="profile-form__password-toggle"
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={onToggle}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </Button>
      </div>
      {hint ? (
        <p id={hintId} className="form-help">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="profile-form__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ProfileForm({
  fullName: savedFullName,
  email,
  onUpdate,
  className = '',
}: ProfileFormProps) {
  const baseId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const [fullName, setFullName] = useState(savedFullName);
  const [previousPassword, setPreviousPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPrevious, setShowPrevious] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errorFullName, setErrorFullName] = useState('');
  const [errorPreviousPassword, setErrorPreviousPassword] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [errorPasswordConfirm, setErrorPasswordConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [saveError, setSaveError] = useState('');

  const ids = {
    fullName: `${baseId}-full-name`,
    email: `${baseId}-email`,
    previousPassword: `${baseId}-pass-prev`,
    password: `${baseId}-pass`,
    passwordConfirm: `${baseId}-pass-confirm`,
  };

  function clearMessages() {
    setErrorFullName('');
    setErrorPreviousPassword('');
    setErrorPassword('');
    setErrorPasswordConfirm('');
    setSaved('');
    setSaveError('');
  }

  function clearPasswords() {
    setPreviousPassword('');
    setPassword('');
    setPasswordConfirm('');
  }

  /** Checks the fields and returns the id of the first invalid one, or null when all are valid. */
  function validate(): string | null {
    const invalid: string[] = [];

    if (fullName.trim().length < 2) {
      setErrorFullName('El nombre debe tener al menos 2 caracteres.');
      invalid.push(ids.fullName);
    }

    const changingPassword = !!(previousPassword || password || passwordConfirm);
    if (changingPassword) {
      if (!previousPassword) {
        setErrorPreviousPassword('Ingresa tu contraseña actual.');
        invalid.push(ids.previousPassword);
      }
      if (!password) {
        setErrorPassword('Ingresa la nueva contraseña.');
        invalid.push(ids.password);
      } else if (initialPasswordProblem(password)) {
        setErrorPassword(initialPasswordProblem(password)!);
        invalid.push(ids.password);
      } else if (password === previousPassword) {
        setErrorPassword('La nueva contraseña debe ser distinta de la actual.');
        invalid.push(ids.password);
      }
      if (!passwordConfirm) {
        setErrorPasswordConfirm('Confirma la nueva contraseña.');
        invalid.push(ids.passwordConfirm);
      } else if (password && passwordConfirm !== password) {
        setErrorPasswordConfirm('Las contraseñas no coinciden.');
        invalid.push(ids.passwordConfirm);
      }
    }

    return invalid[0] ?? null;
  }

  function focusField(id: string) {
    document.getElementById(id)?.focus();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    clearMessages();
    const firstInvalid = validate();
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    const nameChanged = fullName.trim() !== savedFullName;
    if (!nameChanged && !password) {
      setSaved('No hay cambios que guardar.');
      return;
    }

    let focusTarget: string | null = null;
    setSaving(true);
    try {
      await onUpdate({ fullName: fullName.trim(), previousPassword, password });
      setFullName(fullName.trim());
      clearPasswords();
      setSaved(
        nameChanged && password
          ? 'Nombre y contraseña actualizados. Se cerraron tus otras sesiones.'
          : password
            ? 'Contraseña actualizada. Se cerraron tus otras sesiones.'
            : 'Nombre actualizado.',
      );
    } catch (err) {
      if (err instanceof ApiError && err.body?.code === 'wrong_current_password') {
        setErrorPreviousPassword('La contraseña actual no es correcta.');
        focusTarget = ids.previousPassword;
      } else if (fieldErrors(err, ['newPassword']).newPassword) {
        setErrorPassword(fieldErrors(err, ['newPassword']).newPassword);
        focusTarget = ids.password;
      } else if (err instanceof ApiError && err.body?.code === 'same_password') {
        setErrorPassword('La nueva contraseña debe ser distinta de la actual.');
        focusTarget = ids.password;
      } else {
        setSaveError(errorMessage(err, 'No se pudo actualizar el perfil. Intenta de nuevo.'));
      }
    } finally {
      setSaving(false);
      // The submit button is disabled while saving, which drops keyboard focus to the page: put it back.
      requestAnimationFrame(() => {
        if (focusTarget) focusField(focusTarget);
        else formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
      });
    }
  }

  return (
    <form
      ref={formRef}
      className={['profile-form', className].filter(Boolean).join(' ')}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="profile-form__columns">
        <fieldset className="profile-form__section">
          <legend className="profile-form__title">Tus datos</legend>

          <div className="profile-form__field">
            <label htmlFor={ids.fullName}>
              Nombre completo
              <span className="form-required">(Obligatorio)</span>
            </label>
            <input
              id={ids.fullName}
              name="fullName"
              type="text"
              required
              aria-required="true"
              autoComplete="name"
              placeholder="ej. María López Hernández"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={!!errorFullName}
              aria-describedby={errorFullName ? `${ids.fullName}-error` : undefined}
            />
            {errorFullName ? (
              <p id={`${ids.fullName}-error`} className="profile-form__error" role="alert">
                {errorFullName}
              </p>
            ) : null}
          </div>

          <div className="profile-form__field">
            <label htmlFor={ids.email}>Dirección de correo electrónico</label>
            <input id={ids.email} name="email" type="email" value={email} readOnly disabled />
            <p className="form-help">El correo electrónico no se puede modificar.</p>
          </div>
        </fieldset>

        <fieldset className="profile-form__section">
          <legend className="profile-form__title">Cambia tu contraseña</legend>

          <PasswordField
            id={ids.previousPassword}
            label="Contraseña actual"
            autoComplete="current-password"
            hint="Déjala vacía si no quieres cambiar tu contraseña."
            value={previousPassword}
            onChange={setPreviousPassword}
            visible={showPrevious}
            onToggle={() => setShowPrevious((v) => !v)}
            error={errorPreviousPassword}
          />
          <PasswordField
            id={ids.password}
            label="Contraseña nueva"
            hint="Al menos 10 caracteres, con una letra y un número."
            value={password}
            onChange={setPassword}
            visible={showNew}
            onToggle={() => setShowNew((v) => !v)}
            error={errorPassword}
          />
          <PasswordField
            id={ids.passwordConfirm}
            label="Confirma la contraseña nueva"
            value={passwordConfirm}
            onChange={setPasswordConfirm}
            visible={showConfirm}
            onToggle={() => setShowConfirm((v) => !v)}
            error={errorPasswordConfirm}
          />
        </fieldset>
      </div>

      <div className="profile-form__footer">
        {saveError ? (
          <p className="profile-form__error" role="alert">
            {saveError}
          </p>
        ) : null}
        <p className="profile-form__status" role="status">
          {saved}
        </p>
        <div className="profile-form__actions">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Guardando…' : 'Actualizar perfil'}
          </Button>
        </div>
      </div>
    </form>
  );
}
