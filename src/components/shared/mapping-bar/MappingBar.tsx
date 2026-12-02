import type { CSSProperties } from 'react';
import { editionMappingStatus, mappedFraction } from '../../../core/utils/survey-editions';
import { Tooltip } from '../tooltip/Tooltip';
import './mapping-bar.css';

export interface MappingBarEdition {
  id?: string;
  name: string;
  year: number;
  mappedColumns: number;
  totalColumns: number;
}

/** Con más segmentos que estos se pegan más y pierden el redondeo, para que quepan. */
const DENSE_AFTER = 12;

/** «12/95 columnas», el detalle de una edición. */
function columnsLabel({ mappedColumns, totalColumns }: MappingBarEdition): string {
  return `${mappedColumns}/${totalColumns} columnas`;
}

interface BarProps {
  editions: MappingBarEdition[];
}

/**
 * Una barra con un segmento por edición, todos del mismo ancho, cada uno lleno según sus columnas
 * mapeadas: verde si está completa, atenuado si es parcial y vacío con contorno de alerta si no
 * tiene mapeo. Cada segmento lleva un tooltip con nombre, año y columnas (solo con mouse: en
 * pantallas táctiles el detalle está en la lista desplegada). Para lectores de pantalla es una
 * imagen con el conteo por estado.
 */
export function MappingBar({ editions }: BarProps) {
  if (editions.length === 0) return null;
  const counts = { complete: 0, partial: 0, unmapped: 0 };
  for (const edition of editions) counts[editionMappingStatus(edition)] += 1;
  const label = `Mapeo por edición: ${counts.complete} ${counts.complete === 1 ? 'completa' : 'completas'}, ${counts.partial} ${counts.partial === 1 ? 'parcial' : 'parciales'}, ${counts.unmapped} sin mapeo`;

  return (
    <span
      className={`mapping-bar${editions.length > DENSE_AFTER ? ' mapping-bar--dense' : ''}`}
      style={{ '--mapping-bar-count': editions.length } as CSSProperties}
      role="img"
      aria-label={label}
    >
      {editions.map((edition, index) => (
        <Tooltip
          key={edition.id ?? index}
          className="mapping-bar__slot"
          describe={false}
          content={`${edition.name} (${edition.year}): ${columnsLabel(edition)}`}
        >
          <Segment edition={edition} />
        </Tooltip>
      ))}
    </span>
  );
}

function Segment({ edition }: { edition: MappingBarEdition }) {
  const status = editionMappingStatus(edition);
  return (
    <span className={`mapping-bar__segment mapping-bar__segment--${status}`}>
      {status === 'unmapped' ? null : (
        <span className="mapping-bar__fill" style={{ width: `${mappedFraction(edition) * 100}%` }} />
      )}
    </span>
  );
}

interface MeterProps {
  edition: MappingBarEdition;
  /** A todo el ancho disponible (la lista del celular) en vez del ancho fijo de la tabla. */
  block?: boolean;
  short?: boolean;
}

/**
 * Las columnas mapeadas de una edición: una barra mini con los colores de `MappingBar` y «x/y».
 * Sin columnas mapeadas, solo «Sin mapeo» en color de alerta.
 */
export function MappingMeter({ edition, block = false, short = false }: MeterProps) {
  const status = editionMappingStatus(edition);
  if (status === 'unmapped') {
    return <span className="mapping-meter__none">Sin mapeo</span>;
  }
  return (
    <span className={`mapping-meter${block ? ' mapping-meter--block' : ''}`}>
      <span className={`mapping-bar__segment mapping-bar__segment--${status} mapping-meter__bar`} aria-hidden="true">
        <span className="mapping-bar__fill" style={{ width: `${mappedFraction(edition) * 100}%` }} />
      </span>
      <span className="mapping-meter__count">
        {edition.mappedColumns}/{edition.totalColumns}
        {short ? ' col.' : <span className="a11y-sr-only"> columnas mapeadas</span>}
      </span>
    </span>
  );
}
