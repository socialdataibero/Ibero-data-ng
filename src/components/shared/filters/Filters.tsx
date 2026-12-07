import {
  useEffect,
  useId,
  useRef,
  useState,
  type DialogHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Button } from 'sectei-library';
import './filters.css';

export interface FilterOption {
  id: string;
  label: string;
  /** Cuántos resultados tiene la opción; se muestra atenuado junto a la etiqueta. */
  count?: number;
  field?: string;
  value?: string;
}

export interface FilterSubsection {
  id: string;
  label: string;
  options: FilterOption[];
}

export interface FilterSection {
  id: string;
  label: string;
  subsections: FilterSubsection[];
}

export interface FiltersProps extends Omit<
  DialogHTMLAttributes<HTMLDialogElement>,
  'onChange' | 'title' | 'open'
> {
  open?: boolean;
  onClose?: () => void;
  title?: string;
  sections?: FilterSection[];
  values?: string[];
  /** Applied filters used as the starting point for edits committed through onApply. */
  appliedValues?: string[];
  initialValues?: string[];
  onChange?: (ids: string[]) => void;
  onApply?: (ids: string[]) => void;
  onClear?: () => void;
  /**
   * Controles que van antes de los filtros y actúan en cuanto se usan, sin «Aplicar» (en el
   * celular, el orden y «Desplegar todas» del armonizador).
   */
  children?: ReactNode;
}

export function Filters({
  open = false,
  onClose,
  title = 'Filtros',
  sections = [],
  values: valuesProp,
  appliedValues,
  initialValues = [],
  onChange,
  onApply,
  onClear,
  children,
  className = '',
  ...rest
}: FiltersProps) {
  const autoId = useId().replace(/:/g, '');
  const idBase = `filters-${autoId}`;
  const titleId = `${idBase}-title`;
  const panelId = `${idBase}-panel`;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const controlled = valuesProp !== undefined;
  const [internalValues, setInternalValues] = useState(initialValues);
  const [draftValues, setDraftValues] = useState<string[] | null>(null);
  const selected = draftValues ?? appliedValues ?? valuesProp ?? internalValues;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    document.body.classList.add('overflow-hidden');

    return () => {
      dialog.close();
      document.body.classList.remove('overflow-hidden');
      setDraftValues(null);
    };
  }, [open]);

  function setSelected(next: string[]) {
    if (appliedValues !== undefined) {
      setDraftValues(next);
      return;
    }
    if (!controlled) setInternalValues(next);
    onChange?.(next);
  }

  function toggleOption(optionId: string) {
    const already = selected.includes(optionId);
    const next = already ? selected.filter((id) => id !== optionId) : [...selected, optionId];
    setSelected(next);
  }

  function close() {
    onClose?.();
  }

  function clear() {
    setSelected([]);
    if (appliedValues === undefined) onClear?.();
  }

  function apply() {
    onApply?.(selected);
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    rest.onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== 'Tab') return;

    const first = event.currentTarget.querySelector<HTMLButtonElement>('.filters__header button');
    const last = event.currentTarget.querySelector<HTMLButtonElement>(
      '.filters__footer button:last-child',
    );
    const boundary = event.shiftKey ? first : last;
    if (event.target !== boundary) return;

    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }

  const classes = ['filters', 'menu-side-bg', className].filter(Boolean).join(' ');

  return (
    <dialog
      {...rest}
      ref={dialogRef}
      id={panelId}
      className={classes}
      aria-labelledby={titleId}
      onKeyDown={handleKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
        rest.onClick?.(event);
      }}
    >
      <div className="filters__container">
        <div className="filters__header">
          <h2 id={titleId} className="filters__title">
            {title}
          </h2>
          <button
            type="button"
            className="button-pictogram button-bare-secondary"
            aria-label="Cerrar filtros"
            onClick={close}
          >
            <span className="pictogram-close" aria-hidden="true" />
          </button>
        </div>

        <div className="filters__body">
          {children}
          {sections.length === 0 ? (
            <p className="text-color-secondary m-0">No hay filtros disponibles.</p>
          ) : (
            sections.map((section) => (
              <fieldset key={section.id} className="filters__section">
                <legend className="filters__section-title">{section.label}</legend>

                {(section.subsections ?? []).map((sub) => (
                  <div key={sub.id} className="filters__subsection">
                    <p className="filters__subsection-title">{sub.label}</p>
                    <ul className="checkboxes-nested filters__options">
                      {(sub.options ?? []).map((option) => {
                        const inputId = `${idBase}-${option.id}`;
                        return (
                          <li key={option.id}>
                            <input
                              type="checkbox"
                              id={inputId}
                              name={`${section.id}-${sub.id}`}
                              value={option.id}
                              checked={selected.includes(option.id)}
                              onChange={() => toggleOption(option.id)}
                            />
                            <label htmlFor={inputId}>
                              {/* Un solo elemento: si la etiqueta ocupa dos líneas, el conteo
                                  sigue al texto en vez de quedar en otra columna. */}
                              <span>
                                {option.label}
                                {option.count !== undefined ? (
                                  <span className="filters__count">
                                    ({option.count.toLocaleString('es-MX')})
                                  </span>
                                ) : null}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </fieldset>
            ))
          )}
        </div>

        <div className="filters__footer">
          <Button type="button" variant="bare-secondary" onClick={clear}>
            Limpiar
          </Button>
          <Button type="button" variant="primary" onClick={apply}>
            Aplicar filtros
          </Button>
        </div>
      </div>
    </dialog>
  );
}
