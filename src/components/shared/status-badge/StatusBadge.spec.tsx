import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_STATUS_BADGES,
  StatusBadge,
  accountStates,
  type AccountState,
} from './StatusBadge';
import { iconBadges } from './badges.testing';

const render = (status: string) =>
  iconBadges(renderToStaticMarkup(<StatusBadge status={status} />));

describe('StatusBadge con status', () => {
  it.each<[AccountState, string, string, string]>([
    ['active', 'circle-check', 'success', 'Activa'],
    ['disabled', 'ban', 'muted', 'Desactivada'],
    ['temp-password', 'key', 'warning', 'Contraseña temporal'],
  ])('%s: ícono %s, color %s y texto «%s»', (status, icon, tone, text) => {
    expect(render(status)).toEqual([{ tone, icon, text }]);
  });

  it('el ícono es decorativo y el texto queda visible', () => {
    const html = renderToStaticMarkup(<StatusBadge status="active" />);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).toContain('>Activa</span>');
  });

  it('cada estado del mapa tiene un ícono y un tono distinto: no depende solo del color', () => {
    const looks = Object.values(ACCOUNT_STATUS_BADGES);
    expect(new Set(looks.map((look) => look.icon)).size).toBe(looks.length);
    expect(new Set(looks.map((look) => look.tone)).size).toBe(looks.length);
  });

  it('un valor desconocido no rompe: muestra el texto, sin ícono', () => {
    expect(render('suspendida')).toEqual([{ tone: 'secondary', icon: null, text: 'Suspendida' }]);
    // Ni lo que heredan todos los objetos.
    expect(render('constructor')).toEqual([{ tone: 'secondary', icon: null, text: 'Constructor' }]);
  });

  it('sin status sigue siendo la pastilla de siempre (armonizador)', () => {
    const html = renderToStaticMarkup(<StatusBadge variant="warning">sin mapeo</StatusBadge>);
    expect(html).toBe('<span class="status-badge status-badge--warning">sin mapeo</span>');
  });
});

describe('accountStates', () => {
  it('activa o desactivada y, si aplica, contraseña temporal', () => {
    expect(accountStates({ isActive: true })).toEqual(['active']);
    expect(accountStates({ isActive: false, mustChangePassword: true })).toEqual([
      'disabled',
      'temp-password',
    ]);
  });
});
