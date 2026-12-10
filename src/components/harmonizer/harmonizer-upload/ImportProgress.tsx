import { useEffect, useState } from 'react';
import type { HarmonizerImportPhase } from '../../../core/models/harmonizer.model';

/** Measured end to end on the national Censo 2020 (3.3 GB in ~15 min); only used for the estimate. */
const BYTES_PER_SECOND = 3.5 * 1024 * 1024;

const PHASES: Record<HarmonizerImportPhase, { step: number; text: string }> = {
  checking: { step: 1, text: 'Revisando el archivo' },
  reading: { step: 2, text: 'Leyendo las filas' },
  saving: { step: 3, text: 'Guardando la edición' },
};

function minutes(seconds: number): string {
  const total = Math.max(1, Math.round(seconds));
  if (total < 60) return `${total} s`;
  const m = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${m} min ${rest} s` : `${m} min`;
}

interface Props {
  phase: HarmonizerImportPhase | null;
  rowsRead: number;
  fileSize: number;
  startedAt: number;
}

/**
 * Import progress after the upload: the server cannot report a percentage while DuckDB reads the
 * file, so the page shows the step, the time it has been working and an estimate by file size,
 * and says it is still working when it goes past the estimate (so it does not look stuck).
 */
export function ImportProgress({ phase, rowsRead, fileSize, startedAt }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = (now - startedAt) / 1000;
  const estimate = fileSize / BYTES_PER_SECOND;
  const current = phase ? PHASES[phase] : null;

  return (
    <>
      <p>
        Archivo recibido.{' '}
        {current ? `Paso ${current.step} de 3: ${current.text}…` : 'En espera de procesarse…'}
        {phase === 'reading' && rowsRead > 0
          ? ` ${rowsRead.toLocaleString('es-MX')} filas leídas.`
          : ''}
      </p>
      <progress aria-label="Procesando el archivo" />
      <p className="form-help">
        Lleva {minutes(elapsed)}.{' '}
        {estimate >= 60
          ? elapsed < estimate
            ? `Un archivo de este tamaño tarda unos ${minutes(estimate)}.`
            : 'Está tardando más de lo estimado, pero sigue trabajando.'
          : ''}{' '}
        Si sales de esta página, el proceso sigue en el servidor y la edición aparecerá en la lista
        de encuestas cuando termine.
      </p>
    </>
  );
}
