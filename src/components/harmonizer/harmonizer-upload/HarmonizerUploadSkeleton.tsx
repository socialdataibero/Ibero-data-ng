import { FormSkeleton } from '../../shared/skeleton/FormSkeleton';

export function HarmonizerUploadSkeleton() {
  return (
    <FormSkeleton
      headerAction={false}
      columns={[
        [{ fields: ['input'] }, { fields: ['input', 'input'] }],
        [{ fields: ['input'] }, { fields: ['input', 'input'] }],
      ]}
    />
  );
}
