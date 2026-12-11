import { FormSkeleton } from '../../shared/skeleton/FormSkeleton';

export function HarmonizerNewSurveySkeleton() {
  return (
    <FormSkeleton
      headerAction={false}
      columns={[
        [{ fields: ['input', 'textarea'] }],
        [{ fields: ['input'] }, { fields: ['input'] }],
      ]}
    />
  );
}
