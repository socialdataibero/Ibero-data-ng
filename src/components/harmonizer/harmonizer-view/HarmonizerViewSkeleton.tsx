import { PageHeaderSkeleton } from '../../shared/page-header/PageHeaderSkeleton';
import { Skeleton } from '../../shared/skeleton/Skeleton';
import { SkeletonStatus } from '../../shared/skeleton/SkeletonStatus';
import { TableSkeleton } from '../../shared/skeleton/TableSkeleton';
import './harmonizer-view.css';

export function HarmonizerViewContentSkeleton() {
  return (
    <SkeletonStatus label="Cargando vista armonizada…" className="skeleton-stack">
      <div className="c-harmonizer-view__page-bar" aria-hidden="true">
        <Skeleton width="10rem" height="1.25rem" />
        <div className="c-harmonizer-view__bar-end">
          <Skeleton width="9rem" height="2.5rem" />
          <Skeleton width="9rem" height="2.5rem" />
        </div>
      </div>
      <TableSkeleton columns={5} rows={8} />
    </SkeletonStatus>
  );
}

export function HarmonizerViewSkeleton() {
  return (
    <div className="c-harmonizer-view">
      <PageHeaderSkeleton />
      <div className="container width-fixed c-harmonizer-view__body">
        <HarmonizerViewContentSkeleton />
      </div>
    </div>
  );
}
