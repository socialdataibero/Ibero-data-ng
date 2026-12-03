import { useLocation } from 'react-router-dom';

export function useHarmonizerListHref(): string {
  const { state } = useLocation();
  const listSearch: unknown = state?.harmonizerListSearch;
  return typeof listSearch === 'string' && listSearch.startsWith('?')
    ? `/harmonizer${listSearch}`
    : '/harmonizer';
}
