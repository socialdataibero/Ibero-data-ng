import { describe, expect, it } from 'vitest';
import {
  FOUR_MEMBERS,
  member,
} from '../../components/organization-detail/organization-detail.testing';
import { membersWithRole, roleCounts } from './members';

describe('roleCounts', () => {
  it('cuenta el total y cada rol', () => {
    expect(roleCounts(FOUR_MEMBERS)).toEqual({ all: 4, ADMIN: 1, EDITOR: 2, MEMBER: 1 });
  });

  it('sin miembros, todo en cero', () => {
    expect(roleCounts([])).toEqual({ all: 0, ADMIN: 0, EDITOR: 0, MEMBER: 0 });
  });

  it('sigue a la lista después de un cambio de rol o de quitar a alguien', () => {
    const promoted = FOUR_MEMBERS.map((m) =>
      m.id === 'm-editor1' ? { ...m, role: 'ADMIN' as const } : m,
    );
    expect(roleCounts(promoted)).toEqual({ all: 4, ADMIN: 2, EDITOR: 1, MEMBER: 1 });

    const removed = FOUR_MEMBERS.filter((m) => m.id !== 'm-miembro');
    expect(roleCounts(removed)).toEqual({ all: 3, ADMIN: 1, EDITOR: 2, MEMBER: 0 });
  });
});

describe('membersWithRole', () => {
  it('«Todos» devuelve la misma lista; un rol, solo los suyos y en el mismo orden', () => {
    expect(membersWithRole(FOUR_MEMBERS, 'all')).toBe(FOUR_MEMBERS);
    expect(membersWithRole(FOUR_MEMBERS, 'EDITOR').map((m) => m.id)).toEqual([
      'm-editor1',
      'm-editor2',
    ]);
    expect(membersWithRole([member('a', 'MEMBER')], 'ADMIN')).toEqual([]);
  });
});
