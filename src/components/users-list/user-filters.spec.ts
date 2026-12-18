import { describe, expect, it } from 'vitest';
import { filtersToParams, userFilterSections } from './user-filters';

describe('filtersToParams', () => {
  it('sin filtros no pide nada', () => {
    expect(filtersToParams([])).toEqual({});
  });

  it('convierte rol, organización, estado y contraseña temporal', () => {
    expect(
      filtersToParams([
        'role:ADMIN',
        'role:EDITOR',
        'org:o1',
        'status:inactive',
        'password:temporary',
      ]),
    ).toEqual({
      role: ['ADMIN', 'EDITOR'],
      organizationId: ['o1'],
      status: 'inactive',
      mustChangePassword: true,
    });
    expect(filtersToParams(['password:own', 'status:active'])).toEqual({
      mustChangePassword: false,
      status: 'active',
    });
  });

  it('las dos opciones de un par marcadas es no filtrar por eso', () => {
    expect(
      filtersToParams(['status:active', 'status:inactive', 'password:temporary', 'password:own']),
    ).toEqual({});
  });
});

describe('userFilterSections', () => {
  it('ofrece «Organización» solo cuando hay organizaciones', () => {
    const subsections = (orgs: { id: string; name: string }[]) =>
      userFilterSections(orgs).flatMap((section) => section.subsections.map((sub) => sub.id));
    expect(subsections([])).toEqual(['status', 'password', 'role']);
    expect(subsections([{ id: 'o1', name: 'Ibero' }])).toEqual([
      'status',
      'password',
      'role',
      'organization',
    ]);
  });
});
