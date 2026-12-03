import { HorizontalCardSkeleton } from '../shared/horizontal-card/HorizontalCardSkeleton';
import { OrganizationCardSkeleton } from '../shared/organization-card/OrganizationCardSkeleton';
import { PageHeaderSkeleton } from '../shared/page-header/PageHeaderSkeleton';
import { CardSkeleton } from '../shared/skeleton/CardSkeleton';
import { Skeleton } from '../shared/skeleton/Skeleton';
import { SkeletonStatus } from '../shared/skeleton/SkeletonStatus';
import { RECENT_ITEMS } from './home.constants';
import './home.css';

const RECENT_ROWS = RECENT_ITEMS;
const ACCESS_ITEMS = 3;

/** Placeholder cards for one "recent" column while the dashboard loads. */
export function HomeRecentSkeleton({ kind }: { kind: 'dataset' | 'organization' }) {
  return (
    <SkeletonStatus label="Cargando contenido reciente…" className="c-home__recent-list">
      {Array.from({ length: RECENT_ROWS }, (_, index) => (
        <div key={index} className="c-home__recent-cell" aria-hidden="true">
          {kind === 'dataset' ? (
            <HorizontalCardSkeleton compact />
          ) : (
            <OrganizationCardSkeleton layout="horizontal" compact />
          )}
        </div>
      ))}
    </SkeletonStatus>
  );
}

export function HomeSkeleton() {
  return (
    <div className="c-home">
      <PageHeaderSkeleton action={false} />

      <section className="container width-fixed c-home__section" aria-hidden="true">
        <div className="width-read skeleton-stack">
          <Skeleton width="12rem" height="1.5rem" />
          <Skeleton height="1rem" />
          <Skeleton width="80%" height="1rem" />
        </div>
      </section>

      <section className="container width-fixed c-home__section" aria-hidden="true">
        <Skeleton width="12rem" height="1.5rem" className="m-b-3" />
        <ul className="c-home__access-list">
          {Array.from({ length: ACCESS_ITEMS }, (_, index) => (
            <li key={index}>
              <CardSkeleton className="access-widget" />
            </li>
          ))}
        </ul>
      </section>

      <div className="container width-fixed c-home__section c-home__recent" aria-hidden="true">
        {(['dataset', 'organization'] as const).map((kind) => (
          <div key={kind} className="c-home__recent-column">
            <Skeleton width="16rem" height="1.5rem" />
            <HomeRecentSkeleton kind={kind} />
          </div>
        ))}
      </div>
    </div>
  );
}
