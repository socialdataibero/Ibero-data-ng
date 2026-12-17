import { CardsSectionSkeleton } from '../shared/cards-section/CardsSectionSkeleton';
import { SkeletonStatus } from '../shared/skeleton/SkeletonStatus';
import { TableSkeleton } from '../shared/skeleton/TableSkeleton';

const HEADERS = ['Nombre', 'Correo', 'Organizaciones', 'Estado', ''];

export function UsersListItemsSkeleton() {
  return (
    <SkeletonStatus label="Cargando cuentas…">
      <TableSkeleton headers={HEADERS} rows={6} />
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
