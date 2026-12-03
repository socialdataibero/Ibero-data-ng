import { useLocation } from 'react-router-dom';

const LINKS = [
  { id: 'home', label: 'Inicio', href: '/' },
  { id: 'data', label: 'Datos', href: '/data' },
  { id: 'topics', label: 'Temas', href: '/topics' },
];

/** Menu section of a portal path: a dataset or analysis view (/data/view, /charts) belongs to «Datos». */
function sectionOf(pathname: string): string {
  if (pathname === '/data' || pathname.startsWith('/data/') || pathname === '/charts') return 'data';
  if (pathname === '/topics' || pathname.startsWith('/topics/')) return 'topics';
  return 'home';
}

export function usePortalShell() {
  const { pathname } = useLocation();
  const active = sectionOf(pathname);
  const activeSection = LINKS.find((e) => e.id === active)?.label ?? '';

  return { links: LINKS, active, activeSection };
}
