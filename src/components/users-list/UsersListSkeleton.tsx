import { CardsSectionSkeleton } from '../shared/cards-section/CardsSectionSkeleton';
import { Skeleton } from '../shared/skeleton/Skeleton';
import { SkeletonStatus } from '../shared/skeleton/SkeletonStatus';
import './user-card.css';

const ITEMS = 6;

/** Misma forma y altura que `UserCard`, para que la cuadrícula no salte al cargar. */
function UserCardSkeleton() {
  return (
    <div className="card user-card" aria-hidden="true">
      <div className="user-card__band" />
      <div className="card-body user-card__body">
        <Skeleton width="4rem" height="4rem" className="user-card__avatar" />
        <Skeleton width="60%" height="1.5rem" />
        <Skeleton width="80%" height="0.875rem" />
        <div className="user-card__badges">
          <Skeleton width="4rem" height="1.625rem" />
        </div>
        <div className="user-card__footer">
          <Skeleton width="40%" height="0.875rem" />
        </div>
      </div>
    </div>
  );
}

export function UsersListItemsSkeleton() {
  return (
    <SkeletonStatus label="Cargando cuentas…">
      <ul className="cards-section__grid">
        {Array.from({ length: ITEMS }, (_, index) => (
          <li key={index}>
            <UserCardSkeleton />
          </li>
        ))}
      </ul>
    </SkeletonStatus>
  );
}

export function UsersListSkeleton() {
  return (
    <CardsSectionSkeleton className="c-users-list">
      <UsersListItemsSkeleton />
    </CardsSectionSkeleton>
  );
}
