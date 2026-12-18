/** Un badge de ícono y texto tal como queda en el HTML. `icon` es `null` si no lleva ícono. */
export interface RenderedBadge {
  tone: string;
  icon: string | null;
  text: string;
}

/** Los badges de ícono y texto de un HTML, en orden: «success:circle-check:Activa». */
export function iconBadges(html: string): RenderedBadge[] {
  return [
    ...html.matchAll(
      /<span class="icon-badge icon-badge--([a-z]+)[^"]*">(?:<svg[^>]*data-icon="([a-z-]+)"[^>]*>[\s\S]*?<\/svg>)?([^<]*)<\/span>/g,
    ),
  ].map(([, tone, icon, text]) => ({ tone, icon: icon ?? null, text }));
}

/** Igual que `iconBadges`, en una línea por badge, para comparar listas. */
export const badgeSummary = (html: string) =>
  iconBadges(html).map(({ tone, icon, text }) => `${tone}:${icon ?? '-'}:${text}`);
