import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { CHOOSE_PASSWORD_PATH, RequireAuth } from './core/guards/RequireAuth';
import { RequireSysadmin } from './core/guards/RequireSysadmin';
import { LegacyRedirect } from './core/routing/LegacyRedirect';
import { AppShell } from './components/shared/app-shell/AppShell';
import { PortalShell } from './components/shared/portal/portal-shell/PortalShell';
import { PageNotFound } from './components/shared/page-not-found/PageNotFound';
import { DatasetCreateOrganization } from './components/dataset-create-organization/DatasetCreateOrganization';
import { useInternalLinkNavigation } from './core/hooks/useInternalLinkNavigation';
import { DatasetCreateSkeleton } from './components/dataset-create/DatasetCreateSkeleton';
import { OrganizationCreateSkeleton } from './components/organization-create/OrganizationCreateSkeleton';
import { ProfileSkeleton } from './components/profile/ProfileSkeleton';
import { HarmonizerNewSurveySkeleton } from './components/harmonizer/harmonizer-new-survey/HarmonizerNewSurveySkeleton';
import { HarmonizerUploadSkeleton } from './components/harmonizer/harmonizer-upload/HarmonizerUploadSkeleton';
import { HarmonizerMappingSkeleton } from './components/harmonizer/harmonizer-mapping/HarmonizerMappingSkeleton';
import { HarmonizerHomeSkeleton } from './components/harmonizer/harmonizer-home/HarmonizerHomeSkeleton';
import { HarmonizerViewSkeleton } from './components/harmonizer/harmonizer-view/HarmonizerViewSkeleton';
import { HarmonizerVariablesSkeleton } from './components/harmonizer/harmonizer-variables/HarmonizerVariablesSkeleton';
import { HarmonizerVariableSkeleton } from './components/harmonizer/harmonizer-variable/HarmonizerVariableSkeleton';
import { HarmonizerCodebooksSkeleton } from './components/harmonizer/harmonizer-codebooks/HarmonizerCodebooksSkeleton';
import { HomeSkeleton } from './components/home/HomeSkeleton';
import { DatasetsListSkeleton } from './components/datasets-list/DatasetsListSkeleton';
import { OrganizationsListSkeleton } from './components/organizations-list/OrganizationsListSkeleton';
import { UsersListSkeleton } from './components/users-list/UsersListSkeleton';
import { UserCreateSkeleton } from './components/user-create/UserCreateSkeleton';
import { OrganizationDetailSkeleton } from './components/organization-detail/OrganizationDetailSkeleton';
import { DatasetDetailSkeleton } from './components/dataset-detail/DatasetDetailSkeleton';
import { PortalHomeSkeleton } from './components/portal/portal-home/PortalHomeSkeleton';
import { PortalDataSkeleton } from './components/portal/portal-data/PortalDataSkeleton';
import { PortalTopicsSkeleton } from './components/portal/portal-topics/PortalTopicsSkeleton';
import { PortalChartsViewSkeleton } from './components/portal/portal-charts-view/PortalChartsViewSkeleton';
import { PortalDatasetViewSkeleton } from './components/portal/portal-dataset-view/PortalDatasetViewSkeleton';
import { AnalysisTemplateSkeleton } from './components/analysis-template/AnalysisTemplateSkeleton';

const Login = lazy(() => import('./components/login/Login').then((m) => ({ default: m.Login })));
const ChoosePassword = lazy(() =>
  import('./components/choose-password/ChoosePassword').then((m) => ({
    default: m.ChoosePassword,
  })),
);
const Home = lazy(() => import('./components/home/Home').then((m) => ({ default: m.Home })));
const PortalHome = lazy(() => import('./components/portal/portal-home/PortalHome'));
const PortalData = lazy(() => import('./components/portal/portal-data/PortalData'));
const PortalTopics = lazy(() => import('./components/portal/portal-topics/PortalTopics'));
const PortalDatasetView = lazy(
  () => import('./components/portal/portal-dataset-view/PortalDatasetView'),
);
const PortalChartsView = lazy(
  () => import('./components/portal/portal-charts-view/PortalChartsView'),
);
const DatasetsList = lazy(() =>
  import('./components/datasets-list/DatasetsList').then((m) => ({ default: m.DatasetsList })),
);
const OrganizationsList = lazy(() =>
  import('./components/organizations-list/OrganizationsList').then((m) => ({
    default: m.OrganizationsList,
  })),
);
const OrganizationDetail = lazy(() =>
  import('./components/organization-detail/OrganizationDetail').then((m) => ({
    default: m.OrganizationDetail,
  })),
);
const UsersList = lazy(() =>
  import('./components/users-list/UsersList').then((m) => ({ default: m.UsersList })),
);
const UserCreate = lazy(() =>
  import('./components/user-create/UserCreate').then((m) => ({ default: m.UserCreate })),
);
const OrganizationCreate = lazy(() =>
  import('./components/organization-create/OrganizationCreate').then((m) => ({
    default: m.OrganizationCreate,
  })),
);
const DatasetCreate = lazy(() =>
  import('./components/dataset-create/DatasetCreate').then((m) => ({ default: m.DatasetCreate })),
);
const DatasetDetail = lazy(() =>
  import('./components/dataset-detail/DatasetDetail').then((m) => ({ default: m.DatasetDetail })),
);
const AnalysisTemplate = lazy(() =>
  import('./components/analysis-template/AnalysisTemplate').then((m) => ({
    default: m.AnalysisTemplate,
  })),
);
const Profile = lazy(() =>
  import('./components/profile/Profile').then((m) => ({ default: m.Profile })),
);
const HarmonizerHome = lazy(() =>
  import('./components/harmonizer/harmonizer-home/HarmonizerHome').then((m) => ({
    default: m.HarmonizerHome,
  })),
);
const HarmonizerNewSurvey = lazy(() =>
  import('./components/harmonizer/harmonizer-new-survey/HarmonizerNewSurvey').then((m) => ({
    default: m.HarmonizerNewSurvey,
  })),
);
const HarmonizerUpload = lazy(() =>
  import('./components/harmonizer/harmonizer-upload/HarmonizerUpload').then((m) => ({
    default: m.HarmonizerUpload,
  })),
);
const HarmonizerMapping = lazy(() =>
  import('./components/harmonizer/harmonizer-mapping/HarmonizerMapping').then((m) => ({
    default: m.HarmonizerMapping,
  })),
);
const HarmonizerView = lazy(() =>
  import('./components/harmonizer/harmonizer-view/HarmonizerView').then((m) => ({
    default: m.HarmonizerView,
  })),
);
const HarmonizerVariables = lazy(() =>
  import('./components/harmonizer/harmonizer-variables/HarmonizerVariables').then((m) => ({
    default: m.HarmonizerVariables,
  })),
);
const HarmonizerVariable = lazy(() =>
  import('./components/harmonizer/harmonizer-variable/HarmonizerVariable').then((m) => ({
    default: m.HarmonizerVariable,
  })),
);
const HarmonizerCodebooks = lazy(() =>
  import('./components/harmonizer/harmonizer-codebooks/HarmonizerCodebooks').then((m) => ({
    default: m.HarmonizerCodebooks,
  })),
);
/** The charts of `src/graficas/` with made-up data. Only in development: the build leaves it out. */
const ChartGallery = import.meta.env.DEV
  ? lazy(() =>
      import('./components/chart-gallery/ChartGallery').then((m) => ({ default: m.ChartGallery })),
    )
  : null;

function lazyRoute(path: string, page: ReactNode, skeleton: ReactNode) {
  return (
    <Route
      key={path}
      path={path}
      element={
        <Suspense key={path} fallback={skeleton}>
          {page}
        </Suspense>
      }
    />
  );
}

export function AppRoutes() {
  useInternalLinkNavigation();

  return (
    <Suspense fallback={null}>
      <Routes>
        <Route element={<PortalShell />}>
          {lazyRoute('/', <PortalHome />, <PortalHomeSkeleton />)}
          {lazyRoute('/data', <PortalData />, <PortalDataSkeleton />)}
          {lazyRoute('/topics', <PortalTopics />, <PortalTopicsSkeleton />)}
          {lazyRoute('/charts', <PortalChartsView />, <PortalChartsViewSkeleton />)}
          {lazyRoute('/data/view', <PortalChartsView />, <PortalChartsViewSkeleton />)}
          {lazyRoute('/data/datasets/:slug', <PortalDatasetView />, <PortalDatasetViewSkeleton />)}
          <Route path="*" element={<PageNotFound />} />
        </Route>

        {/* Old Spanish portal URLs, already shared since the portal went live. */}
        <Route path="/datos" element={<LegacyRedirect to="/data" />} />
        <Route path="/temas" element={<LegacyRedirect to="/topics" />} />
        <Route path="/vistagraficas" element={<LegacyRedirect to="/charts" />} />
        <Route path="/datos/vista-datos" element={<LegacyRedirect to="/data/view" />} />

        <Route path="/login" element={<Login />} />
        {ChartGallery ? <Route path="/dev/graficas" element={<ChartGallery />} /> : null}

        <Route element={<RequireAuth />}>
          {/* Outside the shell: with a temporary password the API refuses what the menu loads. */}
          <Route path={CHOOSE_PASSWORD_PATH} element={<ChoosePassword />} />
          <Route element={<AppShell />}>
            {lazyRoute('/dashboard', <Home />, <HomeSkeleton />)}
            {lazyRoute('/datasets', <DatasetsList />, <DatasetsListSkeleton />)}
            <Route path="/datasets/new" element={<DatasetCreateOrganization />} />
            {/* Same detail page as under /organizations, reached from the datasets catalog so it stays in that section (SDI-131). */}
            {lazyRoute(
              '/datasets/:organizationId/:datasetId',
              <DatasetDetail />,
              <DatasetDetailSkeleton />,
            )}
            {lazyRoute(
              '/datasets/:organizationId/:datasetId/templates',
              <AnalysisTemplate />,
              <AnalysisTemplateSkeleton />,
            )}
            {lazyRoute('/organizations', <OrganizationsList />, <OrganizationsListSkeleton />)}
            <Route element={<RequireSysadmin redirectTo="/organizations" />}>
              {lazyRoute(
                '/organizations/new',
                <OrganizationCreate />,
                <OrganizationCreateSkeleton />,
              )}
            </Route>
            {lazyRoute(
              '/organizations/:organizationId',
              <OrganizationDetail />,
              <OrganizationDetailSkeleton />,
            )}
            {lazyRoute(
              '/organizations/:organizationId/datasets/new',
              <DatasetCreate />,
              <DatasetCreateSkeleton />,
            )}
            {lazyRoute(
              '/organizations/:organizationId/datasets/:datasetId/edit',
              <DatasetCreate />,
              <DatasetCreateSkeleton />,
            )}
            {lazyRoute(
              '/organizations/:organizationId/datasets/:datasetId',
              <DatasetDetail />,
              <DatasetDetailSkeleton />,
            )}
            {lazyRoute(
              '/organizations/:organizationId/datasets/:datasetId/templates',
              <AnalysisTemplate />,
              <AnalysisTemplateSkeleton />,
            )}
            <Route element={<RequireSysadmin redirectTo="/dashboard" />}>
              {lazyRoute('/users', <UsersList />, <UsersListSkeleton />)}
              {lazyRoute('/users/new', <UserCreate />, <UserCreateSkeleton />)}
            </Route>
            {lazyRoute('/profile', <Profile />, <ProfileSkeleton />)}
            {lazyRoute('/harmonizer', <HarmonizerHome />, <HarmonizerHomeSkeleton />)}
            {lazyRoute(
              '/harmonizer/new-survey',
              <HarmonizerNewSurvey />,
              <HarmonizerNewSurveySkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/surveys/:surveyId/edit',
              <HarmonizerNewSurvey />,
              <HarmonizerNewSurveySkeleton />,
            )}
            {lazyRoute('/harmonizer/upload', <HarmonizerUpload />, <HarmonizerUploadSkeleton />)}
            {lazyRoute(
              '/harmonizer/datasets/:datasetId/mapping',
              <HarmonizerMapping />,
              <HarmonizerMappingSkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/datasets/:datasetId/harmonized',
              <HarmonizerView />,
              <HarmonizerViewSkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/surveys/:surveyId/variables',
              <HarmonizerVariables />,
              <HarmonizerVariablesSkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/surveys/:surveyId/variables/:variableId',
              <HarmonizerVariable />,
              <HarmonizerVariableSkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/surveys/:surveyId/codebooks',
              <HarmonizerCodebooks />,
              <HarmonizerCodebooksSkeleton />,
            )}
            {lazyRoute(
              '/harmonizer/surveys/:surveyId/harmonized',
              <HarmonizerView />,
              <HarmonizerViewSkeleton />,
            )}
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
