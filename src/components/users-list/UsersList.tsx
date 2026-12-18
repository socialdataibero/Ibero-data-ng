import { useId, useRef } from 'react';
import { Button, SearchField } from 'sectei-library';
import { PageHeader } from '../shared/page-header/PageHeader';
import { Paginator } from '../shared/paginator/Paginator';
import { Filters } from '../shared/filters/Filters';
import { ConfirmDialog } from '../shared/confirm-dialog/ConfirmDialog';
import { PasswordField } from '../profile/ProfileForm';
import type { AccountSort } from '../../core/models/user.model';
import { CRUMBS, SORT_OPTIONS, useUsersList } from './useUsersList';
import { PAGE_SIZES, pageSizeFrom } from './page-size';
import { UsersListItemsSkeleton } from './UsersListSkeleton';
import { UserCard } from './UserCard';
import { UserOrganizationsDialog } from './UserOrganizationsDialog';
import '../shared/cards-section/cards-section.css';
import '../profile/profile-form.css';
import './users-list.css';

export function UsersList() {
  const sortId = useId();
  const pageSizeId = useId();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const state = useUsersList();
  const { pending } = state;

  // Como en las encuestas del armonizador: al cambiar de página, la lista vuelve a verse desde
  // arriba y el foco queda en su título (el paginador está al final de la cuadrícula).
  function handlePageChange(target: number) {
    if (target === state.page) return;
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    state.goTo(target);
  }
  const filtering = state.query.trim() !== '' || state.activeFilters.length > 0;

  return (
    <div className="c-users-list cards-section">
      <PageHeader
        title="Usuarios"
        intro="Cuentas de la plataforma. Busca a una persona para ver en qué organizaciones está, desactivar su cuenta o restablecer su contraseña."
        crumbs={CRUMBS}
        action={
          // Por ahora solo el administrador del sistema crea cuentas (el servidor también lo exige).
          state.canCreate ? (
            <Button type="button" variant="primary" icon="pictogram-add" href="/users/new">
              Agregar usuario
            </Button>
          ) : undefined
        }
      />

      <section
        className="container width-fixed cards-section__body"
        aria-labelledby="users-subtitle"
      >
        <h2
          id="users-subtitle"
          className="cards-section__subtitle m-t-0"
          ref={resultsHeading}
          tabIndex={-1}
        >
          Cuentas
          {!state.loading && !state.loadError ? (
            <span className="cards-section__count">{state.total}</span>
          ) : null}
        </h2>

        <div className="cards-section__tools">
          <div className="cards-section__search">
            <SearchField
              searchProperty="fullName"
              placeholder='Busca por nombre o correo, por ejemplo "Admin"…'
              id="search-users"
              onSearch={(text) => state.onSearch(String(text ?? ''))}
            />
          </div>

          <div className="cards-section__bar">
            <div className="cards-section__actions">
              <Button
                type="button"
                variant="secondary"
                icon="pictogram-filter"
                onClick={() => state.setFiltersOpen(true)}
              >
                Filtros
                {state.activeFilters.length > 0 ? ` (${state.activeFilters.length})` : ''}
              </Button>
            </div>

            <div className="cards-section__sort">
              <label htmlFor={sortId}>Ordenar por</label>
              <select
                id={sortId}
                name="sort"
                value={state.sortOrder}
                onChange={(e) => state.onSortChange(e.target.value as AccountSort)}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="cards-section__sort c-users-list__page-size">
              <label htmlFor={pageSizeId}>Cuentas por página</label>
              <select
                id={pageSizeId}
                name="limit"
                value={state.pageSize}
                onChange={(e) => state.setPageSize(pageSizeFrom(e.target.value))}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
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
            {filtering
              ? 'Ninguna cuenta coincide con la búsqueda.'
              : 'No hay cuentas para mostrar.'}
          </p>
        ) : (
          <ul className="cards-section__grid" aria-label="Cuentas de la plataforma">
            {state.accounts.map((account) => (
              <li key={account.id}>
                <UserCard
                  account={account}
                  isMe={state.isMe(account)}
                  onAction={state.request}
                  onShowOrganizations={state.showOrganizations}
                />
              </li>
            ))}
          </ul>
        )}

        <Paginator page={state.page} totalPages={state.totalPages} onChange={handlePageChange} />
      </section>

      <Filters
        open={state.filtersOpen}
        onClose={() => state.setFiltersOpen(false)}
        title="Filtros"
        sections={state.filterSections}
        appliedValues={state.activeFilters}
        onApply={state.setActiveFilters}
      />

      <UserOrganizationsDialog account={state.orgsOf} onClose={state.hideOrganizations} />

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

function DialogError({ text }: { text: string | null }) {
  return text ? (
    <p className="profile-form__error c-users-list__dialog-error" role="alert">
      {text}
    </p>
  ) : null;
}
