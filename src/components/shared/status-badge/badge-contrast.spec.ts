import { describe, expect, it } from 'vitest';
import libraryCss from 'sectei-library/style.css?raw';
import appCss from '../../../styles.css?raw';
import badgeCss from './status-badge.css?raw';
import { ACCOUNT_STATUS_BADGES } from './StatusBadge';
import { ROLE_BADGES } from '../role-badge/RoleBadge';

/*
 * El texto de cada badge (13px) debe contrastar al menos 4.5:1 (WCAG AA) en claro y en oscuro,
 * sobre los fondos donde aparece: la card de «Usuarios» y la lista de «Miembros». Los colores se
 * leen del CSS real: los tonos de `status-badge.css` y los tokens de la librería y de la app.
 */

type Tokens = Record<string, string>;

const LIGHT = new Set([':root', "body[data-theme='light']", 'body[data-profile]']);
const DARK = "body[data-theme='dark']";

/** Bloques `selector { … }` sin anidar, sin comentarios. */
function blocks(css: string): { selectors: string[]; body: string }[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector.split(',').map((part) => part.trim()),
    body,
  }));
}

function customProperties(body: string): Tokens {
  return Object.fromEntries(
    [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

/** Los tokens que valen con un tema: primero la librería y luego la app, en el orden de carga. */
function tokensFor(theme: 'light' | 'dark'): Tokens {
  const tokens: Tokens = {};
  const apply = (css: string, test: (selectors: string[]) => boolean) => {
    for (const block of blocks(css)) {
      if (test(block.selectors)) Object.assign(tokens, customProperties(block.body));
    }
  };
  const isLight = (selectors: string[]) => selectors.some((s) => LIGHT.has(s));
  const isDark = (selectors: string[]) => selectors.length === 1 && selectors[0] === DARK;
  apply(libraryCss, isLight);
  apply(appCss, isLight);
  if (theme === 'dark') {
    apply(libraryCss, isDark);
    apply(appCss, isDark);
  }
  return tokens;
}

/** `var(--a)` o `var(--a, #fff)` hasta llegar a un color hexadecimal. */
function resolve(value: string, tokens: Tokens, depth = 0): string {
  const match = value.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/);
  if (!match) return value;
  if (depth > 20) throw new Error(`Ciclo al resolver ${value}`);
  const next = tokens[match[1]] ?? match[2];
  if (next === undefined) throw new Error(`Token sin valor: ${match[1]}`);
  return resolve(next.trim(), tokens, depth + 1);
}

/** El color de cada tono: `.icon-badge--x { color }` y, en oscuro, su regla bajo `body[data-theme='dark']` si la tiene. */
function toneColors(theme: 'light' | 'dark'): Record<string, string> {
  const base: Record<string, string> = {};
  const darkOverrides: Record<string, string> = {};
  for (const block of blocks(badgeCss)) {
    const color = block.body.match(/(?:^|[;\s])color:\s*([^;]+);/)?.[1].trim();
    if (!color) continue;
    for (const selector of block.selectors) {
      const light = selector.match(/^\.icon-badge--([a-z]+)$/);
      const dark = selector.match(/^body\[data-theme='dark'\] \.icon-badge--([a-z]+)$/);
      if (light) base[light[1]] = color;
      if (dark) darkOverrides[dark[1]] = color;
    }
  }
  return theme === 'dark' ? { ...base, ...darkOverrides } : base;
}

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? [...value].map((c) => c + c).join('') : value;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Dónde aparecen los badges: la card de «Usuarios» y la lista de «Miembros» (el fondo de la página). */
const BACKGROUNDS = {
  light: { 'card de Usuarios': 'var(--color-neutral-0)', 'lista de Miembros': 'var(--bg)' },
  dark: { 'card de Usuarios': 'var(--color-secondary-11)', 'lista de Miembros': 'var(--bg)' },
};

const TONES = [
  ...new Set(
    [...Object.values(ACCOUNT_STATUS_BADGES), ...Object.values(ROLE_BADGES)].map((l) => l.tone),
  ),
];

describe.each(['light', 'dark'] as const)('contraste de los badges en tema %s', (theme) => {
  const tokens = tokensFor(theme);
  const colors = toneColors(theme);

  it('cada tono que usan los mapas tiene su color en el CSS', () => {
    for (const tone of TONES) expect(colors[tone], tone).toBeDefined();
  });

  it.each(TONES)('%s se lee (≥ 4.5:1) sobre sus fondos', (tone) => {
    const text = resolve(colors[tone], tokens);
    for (const [where, background] of Object.entries(BACKGROUNDS[theme])) {
      const ratio = contrast(text, resolve(background, tokens));
      expect(ratio, `${tone} (${text}) sobre ${where}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
