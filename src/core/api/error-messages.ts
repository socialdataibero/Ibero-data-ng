import { analysisErrorText } from './analysis-error-messages';
import type { ApiErrorBody } from './api-error-body';
import { harmonizerErrorText } from './harmonizer-error-messages';
import { translateValidationDetail } from './validation-messages';

/** Codes any module can return. */
const GENERAL_MESSAGES: Record<string, string> = {
  stale_edit:
    'Alguien más guardó cambios después de que abriste esta página. Tus cambios no se guardaron: copia lo que necesites, recarga para ver la versión nueva y vuelve a guardar.',
  insufficient_role: 'No tienes el rol necesario en esta organización para hacer esto.',
  last_admin:
    'La organización debe tener al menos una persona administradora. Nombra a otra antes de quitar o cambiar el rol de esta.',
  organization_slug_taken: 'Ese identificador ya está en uso; prueba con otro.',
  already_member:
    'Esa persona ya pertenece a la organización. Para cambiar su rol, usa «Cambiar rol» en la lista.',
  user_not_found: 'Esa persona ya no existe. Recarga la página.',
  account_inactive:
    'Esa cuenta está desactivada. El administrador del sistema tiene que reactivarla antes de agregarla.',
  own_account:
    'No puedes desactivar ni restablecer tu propia cuenta. Tu contraseña la cambias en tu perfil.',
  sysadmin_required: 'Solo el administrador del sistema puede hacer esto.',
  password_change_required: 'Entraste con una contraseña temporal. Elige la tuya para seguir.',
  same_password: 'La nueva contraseña debe ser distinta de la actual.',
  rate_limited: 'Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.',
  internal_error:
    'Ocurrió un error inesperado en el servidor. Inténtalo de nuevo; si se repite, avisa al administrador.',
};

/**
 * Spanish text for an API error the app knows by its `code`, or null to fall back to the
 * server message. The server always answers in English; this is where the UI localizes it.
 */
export function translateApiError(body: ApiErrorBody | null): string | null {
  if (!body?.code) return null;
  if (body.code === 'validation_error' && body.details?.[0]) {
    return translateValidationDetail(body.details[0]);
  }
  if (body.code === 'account_is_last_admin') return lastAdminText(body);
  return (
    harmonizerErrorText(body) ?? analysisErrorText(body) ?? GENERAL_MESSAGES[body.code] ?? null
  );
}

/** Nombra las organizaciones que se quedarían sin nadie que las administre. */
function lastAdminText(body: ApiErrorBody): string {
  const organizations = Array.isArray(body.params?.organizations) ? body.params.organizations : [];
  const names = organizations
    .map((organization) => (organization as { name?: unknown }).name)
    .filter((name): name is string => typeof name === 'string')
    .map((name) => `«${name}»`);
  const where =
    names.length === 0
      ? 'de una organización'
      : names.length === 1
        ? `de ${names[0]}`
        : `de ${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
  return `No se puede desactivar: es la única persona administradora ${where}. Primero nombra a otra persona como Administrador.`;
}

export { translateValidationDetail };
