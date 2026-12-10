/** A size in MB (1 MB = 1024 × 1024 bytes, as in the upload limits), one decimal. */
export function sizeInMegabytes(bytes: number): string {
  const mb = bytes / 1024 ** 2;
  if (bytes > 0 && mb < 0.1) return '< 0.1 MB';
  return `${mb.toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}
