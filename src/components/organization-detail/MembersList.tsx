import type { ReactNode } from 'react';
import { Button } from 'sectei-library';
import { EmptyState } from '../shared/empty-state/EmptyState';
import { ORG_ROLE_LABEL, type OrganizationMember } from '../../core/models/user.model';
import {
  ROLE_FILTERS,
  membersWithRole,
  roleCounts,
  type RoleFilter,
} from '../../core/utils/members';
import { MemberRow } from './MemberRow';

export interface MembersListProps {
  members: OrganizationMember[];
  filter: RoleFilter;
  onFilterChange: (filter: RoleFilter) => void;
  isMe: (member: OrganizationMember) => boolean;
  canManage: boolean;
  /** El formulario de alta está abierto: no se repite el botón de agregar. */
  addOpen: boolean;
  onAdd: () => void;
  onChangeRole: (member: OrganizationMember) => void;
  onRemove: (member: OrganizationMember) => void;
  /** Lo que va entre el título y la lista: el aviso del último cambio y el formulario de alta. */
  children?: ReactNode;
}

const FILTER_LABEL: Record<RoleFilter, string> = { all: 'Todos', ...ORG_ROLE_LABEL };

/**
 * «Miembros»: título con contador, chips por rol y una fila por persona. Solo dibuja: los datos y
 * las acciones llegan por props (los pone `OrganizationMembers`), así que la lista y los contadores
 * siempre reflejan los miembros que devolvió el servidor.
 */
export function MembersList({
  members,
  filter,
  onFilterChange,
  isMe,
  canManage,
  addOpen,
  onAdd,
  onChangeRole,
  onRemove,
  children,
}: MembersListProps) {
  const counts = roleCounts(members);
  const visible = membersWithRole(members, filter);

  return (
    <>
      <div className="c-organization-detail__members-heading">
        <h2 id="organization-members-title" className="c-organization-detail__list-title">
          Miembros
          <span className="cards-section__count">{members.length}</span>
        </h2>
        {canManage && !addOpen ? (
          <Button type="button" variant="secondary" icon="pictogram-add" onClick={onAdd}>
            Agregar persona
          </Button>
        ) : null}
      </div>

      {children}

      {members.length === 0 ? (
        <EmptyState
          icon="pictogram-group"
          title="Esta organización todavía no tiene miembros"
          actions={
            canManage && !addOpen ? (
              <Button type="button" variant="secondary" icon="pictogram-add" onClick={onAdd}>
                Agregar a la primera persona
              </Button>
            ) : null
          }
        >
          {canManage
            ? 'Agrega a una persona por su correo y elige su rol: verá el contenido privado de la organización.'
            : 'Cuando alguien se una, aparecerá aquí.'}
        </EmptyState>
      ) : (
        <>
          <div className="member-filters" role="group" aria-label="Filtrar miembros por rol">
            {ROLE_FILTERS.map((option) => {
              const active = option === filter;
              return (
                <button
                  key={option}
                  type="button"
                  className={active ? 'member-filter member-filter--active' : 'member-filter'}
                  aria-pressed={active}
                  onClick={() => onFilterChange(option)}
                >
                  {FILTER_LABEL[option]}
                  <span className="member-filter__count">{counts[option]}</span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <p className="c-organization-detail__empty">
              Nadie tiene el rol {FILTER_LABEL[filter]} en esta organización.
            </p>
          ) : (
            <ul className="member-list" aria-label="Miembros de la organización">
              {visible.map((member) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  isMe={isMe(member)}
                  canManage={canManage}
                  onChangeRole={onChangeRole}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
