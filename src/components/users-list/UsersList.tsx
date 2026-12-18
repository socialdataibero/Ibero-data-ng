import { useId } from 'react';
import { Link } from 'react-router-dom';
import { SearchField } from 'sectei-library';
import { PageHeader } from '../shared/page-header/PageHeader';
import { Paginator } from '../shared/paginator/Paginator';
import { TableScroll } from '../shared/table-scroll/TableScroll';
import { OverflowMenu } from '../shared/overflow-menu/OverflowMenu';
import { ConfirmDialog } from '../shared/confirm-dialog/ConfirmDialog';
import { StatusBadge } from '../shared/status-badge/StatusBadge';
import { PasswordField } from '../profile/ProfileForm';
import { ORG_ROLE_LABEL, type Account } from '../../core/models/user.model';
import { CRUMBS, STATUS_OPTIONS, useUsersList, type StatusFilter } from './useUsersList';
import { UsersListItemsSkeleton } from './UsersListSkeleton';
import '../shared/cards-section/cards-section.css';
import '../profile/profile-form.css';
import './users-list.css';

export function UsersList() {
  const statusId = useId();
  const state = useUsersList();
  const { pending } = state;

  return (
    <div className="c-users-list cards-section">
      <PageHeader
        title="Usuarios"
        intro="Cuentas de la plataforma. Busca a una persona para ver en qué organizaciones está, desactivar su cuenta o restablecer su contraseña."
        crumbs={CRUMBS}
      />

      <section
        className="container width-fixed cards-section__body"
        aria-labelledby="users-subtitle"
      >
        <h2 id="users-subtitle" className="cards-section__subtitle m-t-0">
          Cuentas
          {!state.loading && !state.loadError ? (
            <span className="cards-section__count">{state.total}</span>
          ) : null}
        </h2>

        <div className="cards-section__tools">
          <div className="cards-section__search">
            <SearchField
              searchProperty="fullName"
              placeholder="Busca por nombre o correo…"
              id="search-users"
              onSearch={(text) => state.onSearch(String(text ?? ''))}
            />
          </div>

          <div className="cards-section__bar">
            <div className="cards-section__sort">
              <label htmlFor={statusId}>Estado</label>
              <select
                id={statusId}
                name="status"
                value={state.status}
                onChange={(e) => state.onStatusChange(e.target.value as StatusFilter)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {state.notice ? (
          <p className="c-users-list__success" role="status">
            {state.notice}
          </p>
        ) : null}

        {state.loading ? (
          <UsersListItemsSkeleton />
        ) : state.loadError ? (
          <p className="profile-form__error" role="alert">
            {state.loadError}
          </p>
        ) : state.accounts.length === 0 ? (
          <p className="text-color-secondary m-0">
            {state.query.trim() || state.status !== 'all'
              ? 'Ninguna cuenta coincide con la búsqueda.'
              : 'No hay cuentas para mostrar.'}
          </p>
        ) : (
          <TableScroll label="Cuentas de la plataforma">
            <table className="table-condensed">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Organizaciones</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="c-users-list__actions-cell">
                    <span className="a11y-sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {state.accounts.map((account) => (
                  <tr key={account.id}>
                    <td>
                      {account.fullName}
                      {state.isMe(account) ? (
                        <span className="text-color-secondary"> (tú)</span>
                      ) : null}
                      {account.isSysadmin ? (
                        <span className="c-users-list__note">Administrador del sistema</span>
                      ) : null}
                    </td>
                    <td>{account.email}</td>
                    <td>
                      <Memberships account={account} />
                    </td>
                    <td>
                      {account.isActive ? (
                        <StatusBadge variant="success">Activa</StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral">Desactivada</StatusBadge>
                      )}
                      {account.mustChangePassword ? (
                        <span className="c-users-list__note">Contraseña temporal</span>
                      ) : null}
                    </td>
                    <td className="c-users-list__actions-cell">
                      {state.isMe(account) ? null : (
                        <OverflowMenu
                          label={`Acciones de ${account.fullName}`}
                          variant="bare-secondary"
                          size="small"
                          items={[
                            {
                              id: 'password',
                              label: 'Restablecer contraseña',
                              onSelect: () => state.request('password', account),
                            },
                            account.isActive
                              ? {
                                  id: 'deactivate',
                                  label: 'Desactivar cuenta',
                                  danger: true,
                                  onSelect: () => state.request('deactivate', account),
                                }
                              : {
                                  id: 'reactivate',
                                  label: 'Reactivar cuenta',
                                  onSelect: () => state.request('reactivate', account),
                                },
                          ]}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}

        <Paginator page={state.page} totalPages={state.totalPages} onChange={state.goTo} />
      </section>

      <ConfirmDialog
        open={pending?.action === 'deactivate'}
        title="Desactivar cuenta"
        message={
          pending ? (
            <>
              <p className="m-0">
                ¿Desactivar la cuenta de {pending.account.fullName} ({pending.account.email})? Se
                cerrarán sus sesiones y no podrá entrar hasta que la reactives. Sigue en sus
                organizaciones y su contenido no se borra.
              </p>
              <DialogError text={state.dialogError} />
            </>
          ) : null
        }
        confirmLabel="Desactivar"
        danger
        confirming={state.saving}
        onConfirm={state.confirm}
        onCancel={state.cancel}
      />

      <ConfirmDialog
        open={pending?.action === 'reactivate'}
        title="Reactivar cuenta"
        message={
          pending ? (
            <>
              <p className="m-0">
                ¿Reactivar la cuenta de {pending.account.fullName} ({pending.account.email})? Podrá
                entrar con su contraseña de siempre.
              </p>
              <DialogError text={state.dialogError} />
            </>
          ) : null
        }
        confirmLabel="Reactivar"
        confirming={state.saving}
        onConfirm={state.confirm}
        onCancel={state.cancel}
      />

      <ConfirmDialog
        open={pending?.action === 'password'}
        title="Restablecer contraseña"
        message={
          pending ? (
            <div className="c-users-list__dialog-body">
              <p className="m-0">
                Escribe una contraseña temporal para {pending.account.fullName} (
                {pending.account.email}) y entrégasela; podrá cambiarla en su perfil. Se cerrarán
                todas sus sesiones.
              </p>
              <PasswordField
                id="account-password"
                label={
                  <>
                    Contraseña temporal <span className="form-required">(Obligatoria)</span>
                  </>
                }
                hint="Al menos 10 caracteres, con una letra y un número."
                autoComplete="new-password"
                {...state.passwordField}
              />
              <DialogError text={state.dialogError} />
            </div>
          ) : null
        }
        confirmLabel="Restablecer"
        confirming={state.saving}
        onConfirm={state.confirm}
        onCancel={state.cancel}
      />
    </div>
  );
}

/** Sus organizaciones, cada una con su rol en ella. */
function Memberships({ account }: { account: Account }) {
  if (account.memberships.length === 0) {
    return <span className="text-color-secondary">Sin organización</span>;
  }
  return (
    <ul className="c-users-list__orgs">
      {account.memberships.map(({ organization, role }) => (
        <li key={organization.id}>
          <Link to={`/organizations/${organization.id}`}>{organization.name}</Link>
          <span className="text-color-secondary"> · {ORG_ROLE_LABEL[role]}</span>
        </li>
      ))}
    </ul>
  );
}

function DialogError({ text }: { text: string | null }) {
  return text ? (
    <p className="profile-form__error c-users-list__dialog-error" role="alert">
      {text}
    </p>
  ) : null;
}
