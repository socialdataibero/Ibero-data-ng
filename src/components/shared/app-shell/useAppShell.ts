import { useMemo } from 'react';
import { useAuth } from '../../../core/auth/useAuth';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { SIDE_MENU_ITEMS } from '../../../data/side-menu';
import type { SideMenuItem } from '../side-menu/SideMenu';

export type NavItem = SideMenuItem;

export const NAV_ITEMS: NavItem[] = SIDE_MENU_ITEMS;

/** Menu entries that create or upload harmonizer surveys: only for users who may create one (SDI-91). */
const SURVEY_CREATION_ITEMS = new Set(['harmonizer-new-survey', 'harmonizer-upload']);

function withoutSurveyCreation(items: NavItem[]): NavItem[] {
  return items
    .filter((item) => !SURVEY_CREATION_ITEMS.has(item.id))
    .map((item) =>
      item.subItems ? { ...item, subItems: withoutSurveyCreation(item.subItems) } : item,
    );
}

/** Menu entries only the sysadmin uses; the pages send anyone else away too. */
const SYSADMIN_ITEMS = new Set(['users']);

export function useAppShell() {
  const { currentUser, loading, logout } = useAuth();
  const { canCreate } = useHarmonizerAccess();
  const isSysadmin = currentUser?.isSysadmin ?? false;
  const navItems = useMemo(() => {
    const items = isSysadmin ? NAV_ITEMS : NAV_ITEMS.filter((item) => !SYSADMIN_ITEMS.has(item.id));
    return canCreate ? items : withoutSurveyCreation(items);
  }, [canCreate, isSysadmin]);

  return { currentUser, loading, logout, navItems };
}
