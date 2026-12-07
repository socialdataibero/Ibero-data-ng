import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Button } from 'sectei-library';
import { Popover } from '../../shared/popover/Popover';
import { Tooltip } from '../../shared/tooltip/Tooltip';
import { COMPACT_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import { useVirtualList } from '../../../core/hooks/useVirtualList';
import { isLastVisible, pickerItems, type PickerTab } from '../../../core/utils/variable-selection';
import './variable-picker.css';

const formatCount = (n: number) => n.toLocaleString('es-MX');

export const differencesLabel = (n: number) => `${n} ${n === 1 ? 'diferencia' : 'diferencias'}`;

interface Props {
  /** Todas las variables de la encuesta, en orden alfabético. */
  available: string[];
  hidden: string[];
  /** Las columnas de la tabla (con el filtro de diferencias aplicado). */
  visible: string[];
  /** Diferencias entre ediciones de cada variable que las tiene. */
  diffCounts: Map<string, number>;
  diffOnly: boolean;
  onToggle: (name: string) => void;
  onReset: () => void;
  onHideAll: () => void;
  onClearDiff: () => void;
}

/**
 * Botón «Variables visibles/total» que abre la lista de variables de la vista: búsqueda, filtro
 * Todas / Con diferencias / Ocultas y una casilla por variable (lista virtual: hay encuestas
 * con cientos). En escritorio es un panel junto al botón; en pantallas angostas, un diálogo a
 * pantalla completa con la búsqueda arriba y «Listo» abajo. Los cambios se aplican al marcar.
 */
export function VariablePicker({
  available,
  hidden,
  visible,
  diffCounts,
  diffOnly,
  onToggle,
  onReset,
  onHideAll,
  onClearDiff,
}: Props) {
  const baseId = useId();
  const compact = useMediaQuery(COMPACT_QUERY);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<PickerTab>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const diffNames = useMemo(() => new Set(diffCounts.keys()), [diffCounts]);
  const items = useMemo(
    () => pickerItems(available, tab, query, hiddenSet, diffNames),
    [available, tab, query, hiddenSet, diffNames],
  );
  const list = useVirtualList(items.length, listRef, open);
  const { resetScroll, scrollToIndex } = list;

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const openPicker = () => {
    setQuery('');
    setTab(diffOnly ? 'diff' : 'all');
    setActiveIndex(0);
    setOpen(true);
  };

  // Al abrir, el foco va a la búsqueda.
  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  // Pantallas angostas: diálogo modal nativo (Escape y el fondo lo cierran).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!compact || !dialog) return undefined;
    if (open && !dialog.open) {
      dialog.showModal();
      document.body.classList.add('overflow-hidden');
      searchRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => document.body.classList.remove('overflow-hidden');
  }, [open, compact]);

  // Otra búsqueda u otra pestaña: la lista vuelve arriba.
  useEffect(() => {
    setActiveIndex(0);
    resetScroll();
  }, [tab, query, resetScroll]);

  // Las flechas mueven el foco a una fila que quizá no estaba pintada: se enfoca al pintarse.
  useEffect(() => {
    if (focusIndex === null) return;
    const input = listRef.current?.querySelector<HTMLInputElement>(
      `[data-index="${focusIndex}"] input`,
    );
    if (input) {
      input.focus();
      setFocusIndex(null);
    }
  }, [focusIndex, list.start, list.end]);

  const moveTo = (index: number) => {
    if (items.length === 0) return;
    const next = Math.min(Math.max(index, 0), items.length - 1);
    setActiveIndex(next);
    scrollToIndex(next);
    setFocusIndex(next);
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        moveTo(activeIndex + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (activeIndex === 0) searchRef.current?.focus();
        else moveTo(activeIndex - 1);
        break;
      case 'Home':
        event.preventDefault();
        moveTo(0);
        break;
      case 'End':
        event.preventDefault();
        moveTo(items.length - 1);
        break;
      default:
        break;
    }
  };

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveTo(0);
    }
  };

  const tabs: { id: PickerTab; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: available.length },
    { id: 'diff', label: 'Con diferencias', count: diffCounts.size },
    { id: 'hidden', label: 'Ocultas', count: hidden.length },
  ];

  const onTabsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const index = tabs.findIndex((t) => t.id === tab);
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    setTab(next.id);
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
  };

  const emptyText =
    query.trim() !== ''
      ? 'Ninguna variable coincide con la búsqueda.'
      : tab === 'hidden'
        ? 'No hay variables ocultas.'
        : tab === 'diff'
          ? 'Ninguna variable tiene diferencias entre ediciones.'
          : 'No hay variables.';

  const titleId = `${baseId}-title`;
  const listId = `${baseId}-list`;

  const body = (
    <div className="variable-picker">
      <div className="variable-picker__head">
        {compact ? (
          <h2 id={titleId} className="variable-picker__title">
            Variables
          </h2>
        ) : null}
        <label htmlFor={`${baseId}-search`} className="a11y-sr-only">
          Buscar variable
        </label>
        <input
          ref={searchRef}
          id={`${baseId}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder="Buscar variable"
          autoComplete="off"
        />
        <div className="tabs variable-picker__tabs">
          <div role="tablist" aria-label="Qué variables listar" onKeyDown={onTabsKeyDown}>
            {tabs.map((t) => (
              <button
                key={t.id}
                id={`${baseId}-tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={listId}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
              >
                <span className="variable-picker__tab-label">{t.label}</span>
                <span
                  className={
                    t.id === 'diff' && t.count > 0
                      ? 'variable-picker__count variable-picker__count--alert'
                      : 'variable-picker__count'
                  }
                >
                  {formatCount(t.count)}
                </span>
              </button>
            ))}
          </div>
        </div>
        {diffOnly ? (
          <p className="variable-picker__notice">
            La tabla muestra solo las variables con diferencias.{' '}
            <button type="button" className="variable-picker__link" onClick={onClearDiff}>
              Ver todas
            </button>
          </p>
        ) : null}
      </div>

      <div
        ref={listRef}
        id={listId}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${tab}`}
        className="variable-picker__viewport"
        onScroll={list.onScroll}
        onKeyDown={onListKeyDown}
      >
        {items.length === 0 ? (
          <p className="variable-picker__empty">{emptyText}</p>
        ) : (
          <ul
            className="checkboxes-nested variable-picker__list"
            style={{ paddingTop: list.before, paddingBottom: list.after }}
          >
            {items.slice(list.start, list.end).map((name, offset) => {
              const index = list.start + offset;
              const id = `${baseId}-item-${index}`;
              const checked = !hiddenSet.has(name);
              const differences = diffCounts.get(name);
              const locked = checked && isLastVisible(visible, name);
              return (
                <li
                  key={name}
                  data-virtual-row
                  data-index={index}
                  aria-setsize={items.length}
                  aria-posinset={index + 1}
                  className="variable-picker__item"
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    disabled={locked}
                    tabIndex={index === activeIndex ? 0 : -1}
                    onFocus={() => setActiveIndex(index)}
                    onChange={() => onToggle(name)}
                  />
                  <label
                    htmlFor={id}
                    title={locked ? 'Al menos una variable debe quedar visible.' : undefined}
                  >
                    <span className="variable-picker__name">{name}</span>
                  </label>
                  {differences ? (
                    <Tooltip
                      content={`${differencesLabel(differences)} entre ediciones`}
                      describe={false}
                    >
                      <span className="variable-picker__diff">
                        <span className="pictogram-alert" aria-hidden="true" />
                        {formatCount(differences)}
                        <span className="a11y-sr-only">
                          {' '}
                          {differences === 1 ? 'diferencia' : 'diferencias'}
                        </span>
                      </span>
                    </Tooltip>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="variable-picker__footer">
        <div className="variable-picker__footer-start">
          <Button
            type="button"
            variant="bare-secondary"
            size="small"
            onClick={onReset}
            disabled={hidden.length === 0 && !diffOnly}
          >
            Restablecer
          </Button>
          <Button
            type="button"
            variant="bare-secondary"
            size="small"
            onClick={onHideAll}
            disabled={visible.length <= 1}
          >
            Ocultar todas
          </Button>
        </div>
        <Button type="button" variant="primary" size="small" onClick={() => close(true)}>
          Listo
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="button button-secondary variable-picker__trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <span className="pictogram-table" aria-hidden="true" />
        Variables
        <span className="variable-picker__count">
          {formatCount(visible.length)}/{formatCount(available.length)}
        </span>
        <span className="pictogram-angle-down" aria-hidden="true" />
      </button>

      {compact ? (
        <dialog
          ref={dialogRef}
          className="modal variable-picker-sheet"
          aria-labelledby={titleId}
          onCancel={(event) => {
            event.preventDefault();
            close(true);
          }}
          onClick={(event) => {
            if (event.target === dialogRef.current) close(true);
          }}
        >
          {open ? body : null}
        </dialog>
      ) : (
        <Popover
          open={open}
          onClose={close}
          anchorRef={triggerRef}
          label="Variables de la vista"
          align="end"
          className="variable-picker-popover"
        >
          {body}
        </Popover>
      )}
    </>
  );
}
