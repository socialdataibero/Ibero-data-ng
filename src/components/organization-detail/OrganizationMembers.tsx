import { Button } from 'sectei-library';
import { TableScroll } from '../shared/table-scroll/TableScroll';
import { OverflowMenu } from '../shared/overflow-menu/OverflowMenu';
import { ConfirmDialog } from '../shared/confirm-dialog/ConfirmDialog';
import {
  ORG_ROLE_LABEL,
  type OrganizationMember,
  type OrgRole,
} from '../../core/models/user.model';
import { AddMemberForm, ROLE_HELP, ROLE_OPTIONS } from './AddMemberForm';
import { useOrganizationMembers } from './useOrganizationMembers';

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
 * Quien la administra también agrega personas, cambia su rol y las quita.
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
      <div className="c-organization-detail__members-heading">
        <h2 id="organization-members-title" className="c-organization-detail__list-title">
          Miembros
          <span className="cards-section__count">{members.length}</span>
        </h2>
        {canManage && !state.add.open ? (
          <Button
            type="button"
            variant="secondary"
            icon="pictogram-add"
            onClick={state.add.openAdd}
          >
            Agregar persona
          </Button>
        ) : null}
      </div>

      {state.notice ? (
        <p className="c-organization-detail__success" role="status">
          {state.notice}
        </p>
      ) : null}

      {canManage && state.add.open ? <AddMemberForm add={state.add} /> : null}

      {members.length === 0 ? (
        <p className="c-organization-detail__empty">Esta organización no tiene miembros.</p>
      ) : (
        <TableScroll label="Miembros de la organización">
          <table className="table-condensed">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Correo</th>
                <th scope="col">Rol</th>
                {canManage ? (
                  <th scope="col" className="c-organization-detail__actions-cell">
                    <span className="a11y-sr-only">Acciones</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>
                    {member.user.fullName}
                    {state.isMe(member) ? (
                      <span className="text-color-secondary"> (tú)</span>
                    ) : null}
                  </td>
                  <td>{member.user.email}</td>
                  <td>{ORG_ROLE_LABEL[member.role]}</td>
                  {canManage ? (
                    <td className="c-organization-detail__actions-cell">
                      <OverflowMenu
                        label={`Acciones de ${member.user.fullName}`}
                        variant="bare-secondary"
                        size="small"
                        items={[
                          {
                            id: 'role',
                            label: 'Cambiar rol',
                            onSelect: () => state.requestRoleChange(member),
                          },
                          {
                            id: 'remove',
                            label: 'Quitar de la organización',
                            danger: true,
                            onSelect: () => state.requestRemove(member),
                          },
                        ]}
                      />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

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
              {state.isMe(pendingRole.member) && pendingRole.role !== 'ADMIN' ? (
                <p className="m-0">
                  <strong>Es tu propio rol:</strong> si dejas de ser Administrador, ya no podrás
                  gestionar a las personas de esta organización.
                </p>
              ) : null}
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
                {state.isMe(pendingRemove) ? (
                  <>
                    ¿Salir de la organización? Dejarás de ver su contenido privado y ya no podrás
                    gestionar a sus personas.
                  </>
                ) : (
                  <>
                    ¿Quitar a {pendingRemove.user.fullName} ({pendingRemove.user.email}) de la
                    organización? Dejará de ver su contenido privado. Su cuenta no se borra y sigue
                    en sus otras organizaciones.
                  </>
                )}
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
