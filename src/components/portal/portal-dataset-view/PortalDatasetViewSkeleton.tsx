import { Skeleton } from '../../shared/skeleton/Skeleton';
import { SkeletonStatus } from '../../shared/skeleton/SkeletonStatus';
import '../portal-dataset-header/portal-dataset-header.css';
import './portal-dataset-view.css';

export function PortalDatasetViewSkeleton() {
  return (
    <main id="main-content">
      <SkeletonStatus label="Cargando conjunto de datos…">
        <header className="dataset-header" aria-hidden="true">
          <div className="container width-fixed dataset-header__frame">
            <Skeleton width="14rem" height="0.875rem" className="m-b-3 hidden-mobile" />
            <div className="dataset-header__body">
              <div className="dataset-header__main skeleton-stack">
                <Skeleton width="70%" height="2.25rem" />
                <Skeleton width="9rem" height="1.5rem" className="skeleton--round" />
              </div>
              <div className="dataset-header__meta skeleton-stack">
                <Skeleton width="12rem" height="1rem" />
                <Skeleton width="10rem" height="1rem" />
                <Skeleton width="14rem" height="1rem" />
              </div>
            </div>
          </div>
        </header>

        <div className="container width-fixed c-portal-dataset__body" aria-hidden="true">
          <div className="skeleton-stack">
            <Skeleton width="10rem" height="1.75rem" />
            <Skeleton width="60%" height="1rem" />
          </div>
          <div className="c-portal-dataset__files">
            {[0, 1].map((index) => (
              <div key={index} className="c-portal-dataset__file">
                <div className="c-portal-dataset__file-text skeleton-stack">
                  <Skeleton width="16rem" height="1.25rem" />
                  <Skeleton width="12rem" height="1rem" />
                </div>
                <Skeleton width="9rem" height="2.75rem" />
              </div>
            ))}
          </div>
          <div className="skeleton-stack">
            <Skeleton width="10rem" height="1.75rem" />
            <Skeleton width="20rem" height="1rem" />
            <Skeleton width="16rem" height="1rem" />
          </div>
        </div>
      </SkeletonStatus>
    </main>
  );
}
