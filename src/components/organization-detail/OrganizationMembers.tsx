import { ConfirmDialog } from '../shared/confirm-dialog/ConfirmDialog';
import {
  ORG_ROLE_LABEL,
  type OrganizationMember,
  type OrgRole,
} from '../../core/models/user.model';
import { AddMemberForm, ROLE_HELP, ROLE_OPTIONS } from './AddMemberForm';
import { useOrganizationMembers } from './useOrganizationMembers';
import { MembersList } from './MembersList';

interface Props {
  organizationId: string;
  members: OrganizationMember[];
  /** Administradores de la organización y el administrador del sistema. */
  canManage: boolean;
  onChanged: () => Promise<void>;
  onOwnRoleChanged: () => void;
}

/**
 * Quiénes forman la organización. Los demás no reciben la lista del servidor, solo cuántos son.
 * Quien la administra también agrega personas, cambia su rol y las quita (menos a sí mismo: su
 * fila no tiene «⋯»). La lista se dibuja en `MembersList`; aquí van el hook y los diálogos.
 */
export function OrganizationMembers({
  organizationId,
  members,
  canManage,
  onChanged,
  onOwnRoleChanged,
}: Props) {
  const state = useOrganizationMembers({ organizationId, members, onChanged, onOwnRoleChanged });
  const { pendingRole, pendingRemove } = state;

  return (
    <section
      className="container width-fixed c-organization-detail__body c-organization-detail__members"
      aria-labelledby="organization-members-title"
    >
      <MembersList
        members={members}
        filter={state.roleFilter}
        onFilterChange={state.setRoleFilter}
        isMe={state.isMe}
        canManage={canManage}
        addOpen={state.add.open}
        onAdd={state.add.openAdd}
        onChangeRole={state.requestRoleChange}
        onRemove={state.requestRemove}
      >
        {state.notice ? (
          <p className="c-organization-detail__success" role="status">
            {state.notice}
          </p>
        ) : null}

        {canManage && state.add.open ? <AddMemberForm add={state.add} /> : null}
      </MembersList>

      <ConfirmDialog
        open={pendingRole !== null}
        title="Cambiar rol"
        message={
          pendingRole ? (
            <div className="profile-form__field c-organization-detail__dialog-field">
              <label htmlFor="member-new-role">Rol de {pendingRole.member.user.fullName}</label>
              <select
                id="member-new-role"
                value={pendingRole.role}
                onChange={(event) => state.setPendingRoleValue(event.target.value as OrgRole)}
                disabled={state.saving}
                aria-describedby="member-new-role-help"
              >
                {ROLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {ORG_ROLE_LABEL[option]}
                  </option>
                ))}
              </select>
              <p id="member-new-role-help" className="form-help">
                {ROLE_HELP}
              </p>
              <DialogError text={state.dialogError} />
            </div>
          ) : null
        }
        confirmLabel="Guardar rol"
        confirming={state.saving}
        onConfirm={state.confirmRoleChange}
        onCancel={state.cancelDialog}
      />

      <ConfirmDialog
        open={pendingRemove !== null}
        title="Quitar de la organización"
        message={
          pendingRemove ? (
            <>
              <p className="m-0">
                ¿Quitar a {pendingRemove.user.fullName} ({pendingRemove.user.email}) de la
                organización? Dejará de ver su contenido privado. Su cuenta no se borra y sigue en
                sus otras organizaciones.
              </p>
              <DialogError text={state.dialogError} />
            </>
          ) : null
        }
        confirmLabel="Quitar"
        danger
        confirming={state.saving}
        onConfirm={state.confirmRemove}
        onCancel={state.cancelDialog}
      />
    </section>
  );
}

function DialogError({ text }: { text: string | null }) {
  return text ? (
    <p className="profile-form__error c-organization-detail__dialog-error" role="alert">
      {text}
    </p>
  ) : null;
}
