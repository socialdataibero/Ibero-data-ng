import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ORG_ROLE_BADGE, ROLE_BADGES, RoleBadge, type BadgeRole } from './RoleBadge';
import { iconBadges } from '../status-badge/badges.testing';

const render = (role: string) => iconBadges(renderToStaticMarkup(<RoleBadge role={role} />));

describe('RoleBadge', () => {
  it.each<[BadgeRole, string, string, string]>([
    ['super-admin', 'crown', 'violet', 'Administrador del sistema'],
    ['admin', 'shield', 'info', 'Administrador'],
    ['editor', 'pencil', 'aqua', 'Editor'],
    ['member', 'user', 'secondary', 'Miembro'],
  ])('%s: ícono %s, color %s y texto «%s»', (role, icon, tone, text) => {
    expect(render(role)).toEqual([{ tone, icon, text }]);
  });

  it('los roles de una organización llegan al badge por el mapa', () => {
    expect(ORG_ROLE_BADGE).toEqual({ ADMIN: 'admin', EDITOR: 'editor', MEMBER: 'member' });
  });

  it('cada rol tiene su propio ícono: no depende solo del color', () => {
    const icons = Object.values(ROLE_BADGES).map((look) => look.icon);
    expect(new Set(icons).size).toBe(icons.length);
  });

  it('un valor desconocido no rompe: muestra el texto, sin ícono', () => {
    expect(render('owner')).toEqual([{ tone: 'secondary', icon: null, text: 'Owner' }]);
    expect(render('toString')).toEqual([{ tone: 'secondary', icon: null, text: 'ToString' }]);
  });
});
