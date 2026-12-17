import { TableScroll } from '../shared/table-scroll/TableScroll';
import { ORG_ROLE_LABEL, type OrganizationMember } from '../../core/models/user.model';

/** Quiénes forman la organización. Los demás no reciben la lista del servidor, solo cuántos son. */
export function OrganizationMembers({ members }: { members: OrganizationMember[] }) {
  return (
    <section
      className="container width-fixed c-organization-detail__body c-organization-detail__members"
      aria-labelledby="organization-members-title"
    >
      <h2 id="organization-members-title" className="c-organization-detail__list-title">
        Miembros
        <span className="cards-section__count">{members.length}</span>
      </h2>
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
              </tr>
            </thead>
            <tbody>
              {members.map(({ id, role, user }) => (
                <tr key={id}>
                  <td>{user.fullName}</td>
                  <td>{user.email}</td>
                  <td>{ORG_ROLE_LABEL[role]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </section>
  );
}
