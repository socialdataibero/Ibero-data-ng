import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { organizationsService } from '../../core/services/organizations.service';
import { ApiError, errorMessage, fieldErrors } from '../../core/api/http';
import { isValidSlug, looksLikeUrl } from '../../core/utils/validation';
import { useAuth } from '../../core/auth/useAuth';
import type { OrganizationCreatedState } from '../organization-detail/useOrganizationMembers';

/** Las mismas reglas que pide el servidor para la contraseña de una cuenta nueva. */
function passwordProblem(password: string): string | null {
  if (password.length < 10) return 'La contraseña debe tener al menos 10 caracteres.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe tener al menos una letra y un número.';
  }
  return null;
}

const ADMIN_FIELDS = ['firstAdmin.email', 'firstAdmin.fullName', 'firstAdmin.password'];

export function useOrganizationCreate() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  // Primer administrador: correo; nombre y contraseña temporal solo si el correo no tiene cuenta.
  const [adminEmail, setAdminEmailValue] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [needsAccount, setNeedsAccount] = useState(false);

  const [errorName, setErrorName] = useState('');
  const [errorSlug, setErrorSlug] = useState('');
  const [errorAdminEmail, setErrorAdminEmail] = useState('');
  const [errorAdminName, setErrorAdminName] = useState('');
  const [errorAdminPassword, setErrorAdminPassword] = useState('');

  /** Otro correo puede tener cuenta: se vuelve a preguntar al servidor. */
  const setAdminEmail = (value: string) => {
    setAdminEmailValue(value);
    setNeedsAccount(false);
  };

  /** Devuelve el id del primer campo con error, o null si todo está bien. */
  const validate = (): string | null => {
    const invalid: string[] = [];

    if (!name.trim()) {
      setErrorName('El nombre es obligatorio.');
      invalid.push('name');
    }

    if (!slug.trim()) {
      setErrorSlug('El identificador de la organización es obligatorio.');
      invalid.push('slug');
    } else if (looksLikeUrl(slug)) {
      setErrorSlug(
        'Esto parece una URL. Aquí escribe un nombre corto para la organización (ej. universidad-ibero).',
      );
      invalid.push('slug');
    } else if (!isValidSlug(slug)) {
      setErrorSlug('Solo se permiten minúsculas, números y guiones.');
      invalid.push('slug');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail.trim())) {
      setErrorAdminEmail('Escribe el correo de quien administrará la organización.');
      invalid.push('admin-email');
    }
    if (needsAccount) {
      if (adminName.trim().length < 2) {
        setErrorAdminName('El nombre debe tener al menos 2 caracteres.');
        invalid.push('admin-name');
      }
      const problem = passwordProblem(adminPassword);
      if (problem) {
        setErrorAdminPassword(problem);
        invalid.push('admin-password');
      }
    }

    return invalid[0] ?? null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorName('');
    setErrorSlug('');
    setErrorAdminEmail('');
    setErrorAdminName('');
    setErrorAdminPassword('');
    setError(null);

    const firstInvalid = validate();
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSaving(true);
    try {
      const organization = await organizationsService.create({
        name: name.trim(),
        slug,
        description: description.trim() || undefined,
        firstAdmin: {
          email: adminEmail.trim(),
          ...(needsAccount ? { fullName: adminName.trim(), password: adminPassword } : {}),
        },
      });
      const state: OrganizationCreatedState = {
        organizationCreated: {
          accountCreated: organization.firstAdmin.accountCreated,
          isMe: organization.firstAdmin.userId === currentUser?.id,
        },
      };
      void navigate(`/organizations/${organization.id}`, { state });
    } catch (err) {
      if (err instanceof ApiError && err.body?.code === 'new_account_details_required') {
        setNeedsAccount(true);
        // Los campos aparecen con este cambio: se enfoca cuando ya están en la página.
        requestAnimationFrame(() => document.getElementById('admin-name')?.focus());
        return;
      }
      if (err instanceof ApiError && err.body?.code === 'organization_slug_taken') {
        setErrorSlug('Ese identificador ya está en uso; prueba con otro.');
        return;
      }
      const matched = fieldErrors(err, ['name', 'slug', ...ADMIN_FIELDS]);
      if (matched.name) setErrorName(matched.name);
      if (matched.slug) setErrorSlug(matched.slug);
      if (matched['firstAdmin.email']) setErrorAdminEmail(matched['firstAdmin.email']);
      if (matched['firstAdmin.fullName']) setErrorAdminName(matched['firstAdmin.fullName']);
      if (matched['firstAdmin.password']) setErrorAdminPassword(matched['firstAdmin.password']);
      if (Object.keys(matched).length === 0) {
        setError(errorMessage(err, 'No se pudo crear la organización.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    saving,
    error,
    fields: {
      name,
      setName,
      slug,
      setSlug,
      description,
      setDescription,
    },
    admin: {
      email: adminEmail,
      setEmail: setAdminEmail,
      fullName: adminName,
      setFullName: setAdminName,
      password: adminPassword,
      setPassword: setAdminPassword,
      showPassword: showAdminPassword,
      toggleShowPassword: () => setShowAdminPassword((shown) => !shown),
      needsAccount,
      myEmail: currentUser?.email ?? '',
    },
    fieldErrors: {
      name: errorName,
      slug: errorSlug,
      adminEmail: errorAdminEmail,
      adminName: errorAdminName,
      adminPassword: errorAdminPassword,
    },
    submit,
  };
}
