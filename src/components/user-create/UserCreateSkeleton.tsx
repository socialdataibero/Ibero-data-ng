import { FormSkeleton } from '../shared/skeleton/FormSkeleton';

export function UserCreateSkeleton() {
  return (
    <FormSkeleton
      columns={[[{ fields: ['input', 'input', 'input'] }]]}
      narrow
      headerAction={false}
    />
  );
}
