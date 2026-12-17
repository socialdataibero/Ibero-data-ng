import type { HarmonizerSurveyDetails } from '../models/harmonizer.model';
import type { OrganizationMembership, OrgRole, User } from '../models/user.model';

type SurveyOwner = Pick<HarmonizerSurveyDetails, 'organizationId'>;

export function canEditSurvey(
  user: User | null,
  memberships: OrganizationMembership[],
  survey: SurveyOwner | null,
): boolean {
  return hasSurveyRole(user, memberships, survey, ['ADMIN', 'EDITOR']);
}

/** Borrar la encuesta completa; borrar una de sus ediciones es editarla. */
export function canDeleteSurvey(
  user: User | null,
  memberships: OrganizationMembership[],
  survey: SurveyOwner | null,
): boolean {
  return hasSurveyRole(user, memberships, survey, ['ADMIN']);
}

function hasSurveyRole(
  user: User | null,
  memberships: OrganizationMembership[],
  survey: SurveyOwner | null,
  roles: OrgRole[],
): boolean {
  if (!user || !survey) return false;
  if (user.isSysadmin) return true;
  return (
    survey.organizationId !== null &&
    memberships.some(
      ({ organization, role }) =>
        organization.id === survey.organizationId && roles.includes(role),
    )
  );
}
