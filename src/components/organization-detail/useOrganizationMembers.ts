import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../core/auth/useAuth';
import { ApiError, errorMessage, fieldErrors } from '../../core/api/http';
import {
  ORG_ROLE_LABEL,
  type OrganizationMember,
  type OrgRole,
} from '../../core/models/user.model';
import { organizationsService } from '../../core/services/organizations.service';

/** Lo que deja el formulario de «Nueva organización» para confirmar qué pasó con su primer administrador. */
export interface OrganizationCreatedState {
  organizationCreated: { accountCreated: boolean; isMe: boolean };
}

function createdNotice({ accountCreated, isMe }: OrganizationCreatedState['organizationCreated']) {
  if (isMe) return 'Organización creada. Tú eres su administrador.';
  return accountCreated
    ? 'Organización creada. Se creó la cuenta de su administrador: entrégale su correo y la contraseña temporal que escribiste; podrá cambiarla en su perfil.'
    : 'Organización creada. Su administrador ya tenía cuenta, así que entra con su contraseña de siempre.';
}

const ADD_FIELDS = ['email', 'fullName', 'password'] as const;
type AddField = (typeof ADD_FIELDS)[number];

/** Las mismas reglas que pide el servidor para la contraseña de una cuenta nueva. */
function passwordProblem(password: string): string | null {
  if (password.length < 10) return 'La contraseña debe tener al menos 10 caracteres.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe tener al menos una letra y un número.';
  }
  return null;
}

interface Options {
  organizationId: string;
  members: OrganizationMember[];
  onChanged: () => Promise<void>;
  onOwnRoleChanged: () => void;
}

/**
 * Alta, cambio de rol y salida de personas de una organización. El servidor decide quién puede y
 * cuida que siempre quede una persona administradora; aquí solo se muestran sus respuestas.
 */
export function useOrganizationMembers({
  organizationId,
  members,
  onChanged,
  onOwnRoleChanged,
}: Options) {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [created] = useState(
    () => (location.state as Partial<OrganizationCreatedState> | null)?.organizationCreated,
  );
  const [notice, setNotice] = useState<string | null>(created ? createdNotice(created) : null);

  // Se muestra una vez: se quita del historial para que recargar o volver no lo repita.
  useEffect(() => {
    if (created) void navigate(location.pathname, { replace: true, state: null });
  }, [created, navigate, location.pathname]);

  // Alta: primero correo y rol; si el correo no tiene cuenta, también nombre y contraseña.
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmailValue] = useState('');
  const [role, setRole] = useState<OrgRole>('MEMBER');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [needsAccount, setNeedsAccount] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addFieldErrors, setAddFieldErrors] = useState<Partial<Record<AddField, string>>>({});

  const [pendingRole, setPendingRole] = useState<{
    member: OrganizationMember;
    role: OrgRole;
  } | null>(null);
  const [pendingRemove, setPendingRemove] = useState<OrganizationMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const isMe = (member: OrganizationMember) => member.userId === currentUser?.id;

  const resetAdd = () => {
    setEmailValue('');
    setRole('MEMBER');
    setFullName('');
    setPassword('');
    setShowPassword(false);
    setNeedsAccount(false);
    setAddError(null);
    setAddFieldErrors({});
  };

  const openAdd = () => {
    resetAdd();
    setNotice(null);
    setAddOpen(true);
  };

  const closeAdd = () => {
    setAddOpen(false);
    resetAdd();
  };

  /** Otro correo puede tener cuenta: se vuelve a preguntar al servidor. */
  const setEmail = (value: string) => {
    setEmailValue(value);
    setNeedsAccount(false);
  };

  const validateAdd = (): Partial<Record<AddField, string>> => {
    const problems: Partial<Record<AddField, string>> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      problems.email = 'Escribe un correo válido.';
    if (needsAccount) {
      if (fullName.trim().length < 2)
        problems.fullName = 'El nombre debe tener al menos 2 caracteres.';
      const problem = passwordProblem(password);
      if (problem) problems.password = problem;
    }
    return problems;
  };

  const submitAdd = async (event: FormEvent) => {
    event.preventDefault();
    setAddError(null);
    const problems = validateAdd();
    setAddFieldErrors(problems);
    const firstInvalid = ADD_FIELDS.find((field) => problems[field]);
    if (firstInvalid) {
      document.getElementById(`member-${firstInvalid}`)?.focus();
      return;
    }
    setAdding(true);
    try {
      const added = await organizationsService.addMemberByEmail(organizationId, {
        email: email.trim(),
        role,
        ...(needsAccount ? { fullName: fullName.trim(), password } : {}),
      });
      await onChanged();
      setNotice(
        `Se agregó a ${added.user.fullName} como ${ORG_ROLE_LABEL[added.role]}.` +
          (added.accountCreated
            ? ' Se creó su cuenta: entrégale su correo y la contraseña temporal que escribiste; podrá cambiarla en su perfil.'
            : ' Ya tenía cuenta, así que entra con su contraseña de siempre.'),
      );
      closeAdd();
    } catch (err) {
      if (err instanceof ApiError && err.body?.code === 'new_account_details_required') {
        setNeedsAccount(true);
        // El campo aparece con este cambio: se enfoca cuando ya está en la página.
        requestAnimationFrame(() => document.getElementById('member-fullName')?.focus());
      } else {
        const byField = fieldErrors(err, [...ADD_FIELDS]);
        setAddFieldErrors(byField);
        if (Object.keys(byField).length === 0) {
          setAddError(errorMessage(err, 'No se pudo agregar a la persona.'));
        }
      }
    } finally {
      setAdding(false);
    }
  };

  const requestRoleChange = (member: OrganizationMember) => {
    setDialogError(null);
    setNotice(null);
    setPendingRole({ member, role: member.role });
  };

  const requestRemove = (member: OrganizationMember) => {
    setDialogError(null);
    setNotice(null);
    setPendingRemove(member);
  };

  const cancelDialog = () => {
    setPendingRole(null);
    setPendingRemove(null);
    setDialogError(null);
  };

  /** Si la persona era uno mismo, también cambia lo que se puede hacer en la página. */
  const finish = async (member: OrganizationMember, text: string) => {
    await onChanged();
    if (isMe(member)) onOwnRoleChanged();
    setNotice(text);
    cancelDialog();
  };

  const confirmRoleChange = async () => {
    if (!pendingRole) return;
    const { member, role: newRole } = pendingRole;
    if (newRole === member.role) {
      cancelDialog();
      return;
    }
    setSaving(true);
    setDialogError(null);
    try {
      await organizationsService.setMemberRole(organizationId, member.userId, newRole);
      await finish(member, `${member.user.fullName} ahora es ${ORG_ROLE_LABEL[newRole]}.`);
    } catch (err) {
      setDialogError(errorMessage(err, 'No se pudo cambiar el rol.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!pendingRemove) return;
    const member = pendingRemove;
    setSaving(true);
    setDialogError(null);
    try {
      await organizationsService.removeMember(organizationId, member.userId);
      await finish(
        member,
        `Se quitó a ${member.user.fullName} de la organización. Su cuenta sigue activa.`,
      );
    } catch (err) {
      setDialogError(errorMessage(err, 'No se pudo quitar a la persona.'));
    } finally {
      setSaving(false);
    }
  };

  return {
    members,
    isMe,
    notice,
    add: {
      open: addOpen,
      email,
      setEmail,
      role,
      setRole,
      fullName,
      setFullName,
      password,
      setPassword,
      showPassword,
      toggleShowPassword: () => setShowPassword((shown) => !shown),
      needsAccount,
      adding,
      error: addError,
      fieldErrors: addFieldErrors,
      openAdd,
      closeAdd,
      submit: submitAdd,
    },
    pendingRole,
    setPendingRoleValue: (value: OrgRole) =>
      setPendingRole((pending) => (pending ? { ...pending, role: value } : pending)),
    pendingRemove,
    saving,
    dialogError,
    requestRoleChange,
    requestRemove,
    cancelDialog,
    confirmRoleChange: () => void confirmRoleChange(),
    confirmRemove: () => void confirmRemove(),
  };
}
