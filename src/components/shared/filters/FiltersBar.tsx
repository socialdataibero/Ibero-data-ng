import { useMemo } from 'react';
import { Button } from 'sectei-library';
import type { FilterSection } from './Filters';
import './filters-bar.css';

interface Props {
  /** Las mismas secciones del panel `Filters`: de ahí salen las etiquetas de los chips. */
  sections: FilterSection[];
  /** Los filtros aplicados (ids de las opciones). */
  active: string[];
  onOpen: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  /** Sin el botón «Filtros» (en el celular, Encuestas lo pone junto al buscador). */
  hideButton?: boolean;
  buttonClassName?: string;
}

/**
 * Botón «Filtros N» que abre el panel `Filters` y, con el panel cerrado, un chip por filtro
 * aplicado (se quita con su ×) y «Limpiar». Lo usan todas las listas con panel de filtros.
 */
export function FiltersBar({
  sections,
  active,
  onOpen,
  onRemove,
  onClear,
  hideButton = false,
  buttonClassName,
}: Props) {
  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const section of sections) {
      for (const sub of section.subsections ?? []) {
        for (const option of sub.options ?? []) map.set(option.id, option.label);
      }
    }
    return map;
  }, [sections]);
  const chips = active.filter((id) => labels.has(id));
  const count = active.length;

  return (
    <div className="filters-bar">
      {hideButton ? null : (
        <Button
          type="button"
          variant="secondary"
          icon="pictogram-filter"
          className={buttonClassName}
          aria-label={
            count > 0
              ? `Filtros: ${count} ${count === 1 ? 'filtro activo' : 'filtros activos'}`
              : undefined
          }
          onClick={onOpen}
        >
          Filtros
          {count > 0 ? <span className="filters-bar__count">{count}</span> : null}
        </Button>
      )}
      {chips.length > 0 ? (
        <ul className="filters-bar__chips" aria-label="Filtros activos">
          {chips.map((id) => (
            <li key={id}>
              <button
                type="button"
                className="chip filters-bar__chip"
                aria-label={`Quitar el filtro ${labels.get(id)}`}
                onClick={() => onRemove(id)}
              >
                {labels.get(id)}
                <span className="pictogram-close" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {count > 0 ? (
        <Button type="button" variant="bare-secondary" size="small" onClick={onClear}>
          Limpiar
        </Button>
      ) : null}
    </div>
  );
}
