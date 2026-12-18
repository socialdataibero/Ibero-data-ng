import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { OrganizationMember } from '../../core/models/user.model';
import type { RoleFilter } from '../../core/utils/members';
import { MembersList, type MembersListProps } from './MembersList';
import { FOUR_MEMBERS, member } from './organization-detail.testing';
import { badgeSummary } from '../shared/status-badge/badges.testing';

function render(
  members: OrganizationMember[],
  options: Partial<Omit<MembersListProps, 'members'>> & { meId?: string } = {},
): string {
  const { meId, ...rest } = options;
  return renderToStaticMarkup(
    <MemoryRouter>
      <MembersList
        members={members}
        filter="all"
        onFilterChange={vi.fn()}
        isMe={(m) => m.userId === meId}
        canManage
        addOpen={false}
        onAdd={vi.fn()}
        onChangeRole={vi.fn()}
        onRemove={vi.fn()}
        {...rest}
      />
    </MemoryRouter>,
  );
}

/** Los correos de las filas que se ven, en orden. */
const rowEmails = (html: string) =>
  [...html.matchAll(/class="member-row__email" title="([^"]+)"/g)].map((match) => match[1]);

/** El contador junto al título «Miembros». */
const headingCount = (html: string) =>
  html.match(/Miembros<span class="cards-section__count">(\d+)<\/span>/)?.[1];

/** Cada chip con su conteo, y cuál está activo. */
const chips = (html: string) =>
  [
    ...html.matchAll(
      /<button type="button" class="member-filter[^"]*" aria-pressed="(true|false)">([^<]+)<span class="member-filter__count">(\d+)<\/span>/g,
    ),
  ].map(([, pressed, label, count]) => `${label}${count}${pressed === 'true' ? '*' : ''}`);

describe('MembersList', () => {
  it('sin miembros: estado vacío con el botón para agregar a la primera persona', () => {
    const html = render([]);
    expect(headingCount(html)).toBe('0');
    expect(html).toContain('Esta organización todavía no tiene miembros');
    expect(html).toContain('Agregar a la primera persona');
    expect(html).not.toContain('member-filters');
    expect(html).not.toContain('member-list');
  });

  it('sin miembros y sin poder administrar: el estado vacío no ofrece agregar', () => {
    const html = render([], { canManage: false });
    expect(html).toContain('Esta organización todavía no tiene miembros');
    expect(html).not.toContain('Agregar');
  });

  it('con un solo miembro: una fila, su rol y los chips con sus conteos', () => {
    const html = render([member('ana', 'ADMIN')]);
    expect(headingCount(html)).toBe('1');
    expect(chips(html)).toEqual(['Todos1*', 'Administrador1', 'Editor0', 'Miembro0']);
    expect(rowEmails(html)).toEqual(['ana@permisos.test']);
    expect(html).toContain(
      '<span class="initials-avatar initials-avatar--medium" aria-hidden="true">PA</span>',
    );
    expect(badgeSummary(html)).toEqual(['info:shield:Administrador']);
  });

  it('cada fila lleva el badge de su rol', () => {
    expect(badgeSummary(render(FOUR_MEMBERS))).toEqual([
      'info:shield:Administrador',
      'aqua:pencil:Editor',
      'aqua:pencil:Editor',
      'secondary:user:Miembro',
    ]);
  });

  it('la fila de quien mira lleva «tú» y no tiene «⋯»; las demás sí', () => {
    const html = render(FOUR_MEMBERS, { meId: 'u-admin' });
    expect(html).toContain('<span class="member-row__me">tú</span>');
    expect(html.match(/class="member-row__me"/g)).toHaveLength(1);
    expect(html).not.toContain('aria-label="Acciones de Persona ADMIN"');
    for (const name of ['EDITOR1', 'EDITOR2', 'MIEMBRO']) {
      expect(html).toContain(`aria-label="Acciones de Persona ${name}"`);
    }
  });

  it('sin poder administrar no hay «⋯» ni botón de agregar', () => {
    const html = render(FOUR_MEMBERS, { canManage: false });
    expect(html).not.toContain('aria-haspopup="menu"');
    expect(html).not.toContain('Agregar persona');
    expect(rowEmails(html)).toHaveLength(4);
  });

  it('tras cambiar un rol o quitar a alguien, lista, contador y chips siguen a lo que devuelve el servidor', () => {
    const before = render(FOUR_MEMBERS);
    expect(headingCount(before)).toBe('4');
    expect(chips(before)).toEqual(['Todos4*', 'Administrador1', 'Editor2', 'Miembro1']);

    // Cambiar el rol: el hook recarga la organización y la lista llega con el rol nuevo.
    const promoted = FOUR_MEMBERS.map((m) =>
      m.id === 'm-editor1' ? { ...m, role: 'ADMIN' as const } : m,
    );
    const afterRole = render(promoted);
    expect(headingCount(afterRole)).toBe('4');
    expect(chips(afterRole)).toEqual(['Todos4*', 'Administrador2', 'Editor1', 'Miembro1']);
    expect(rowEmails(render(promoted, { filter: 'ADMIN' }))).toEqual([
      'admin@permisos.test',
      'editor1@permisos.test',
    ]);

    // Quitar: la lista llega sin esa persona.
    const removed = FOUR_MEMBERS.filter((m) => m.id !== 'm-miembro');
    const afterRemove = render(removed);
    expect(headingCount(afterRemove)).toBe('3');
    expect(chips(afterRemove)).toEqual(['Todos3*', 'Administrador1', 'Editor2', 'Miembro0']);
    expect(rowEmails(afterRemove)).not.toContain('miembro@permisos.test');
  });

  it.each<[RoleFilter, string[]]>([
    ['all', ['admin', 'editor1', 'editor2', 'miembro']],
    ['ADMIN', ['admin']],
    ['EDITOR', ['editor1', 'editor2']],
    ['MEMBER', ['miembro']],
  ])('el filtro %s muestra solo sus filas y queda marcado', (filter, keys) => {
    const html = render(FOUR_MEMBERS, { filter });
    expect(rowEmails(html)).toEqual(keys.map((key) => `${key}@permisos.test`));
    expect(chips(html).filter((chip) => chip.endsWith('*'))).toHaveLength(1);
    // El contador del título siempre es el total, no lo filtrado.
    expect(headingCount(html)).toBe('4');
  });

  it('un filtro sin personas lo dice en vez de dejar la lista vacía', () => {
    const html = render([member('ana', 'ADMIN')], { filter: 'EDITOR' });
    expect(rowEmails(html)).toEqual([]);
    expect(html).toContain('Nadie tiene el rol Editor en esta organización.');
  });
});
