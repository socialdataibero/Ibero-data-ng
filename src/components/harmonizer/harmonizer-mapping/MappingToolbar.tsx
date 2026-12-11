import { useEffect, useRef } from 'react';
import { Button } from 'sectei-library';
import { OverflowMenu, type OverflowMenuItem } from '../../shared/overflow-menu/OverflowMenu';
import type { HarmonizerMappingState } from './useHarmonizerMapping';

/** Arriba de la tabla: buscar en ella y mapear varias columnas a la vez. */
export function MappingToolbar({ mapping }: { mapping: HarmonizerMappingState }) {
  const {
    canEdit,
    rows,
    visibleRows,
    filter,
    setFilter,
    onlyUnmapped,
    setOnlyUnmapped,
    codebook,
    completeWithCodebook,
    mapAllByName,
    clearAll,
    otherEditions,
    copyOpen,
    setCopyOpen,
    copySource,
    setCopySource,
    copyFromEdition,
    copying,
    exportMappingCsv,
    importMappingCsv,
    bulkNotice,
    bulkError,
  } = mapping;
  const fileRef = useRef<HTMLInputElement>(null);
  const copyRef = useRef<HTMLSelectElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const filtering = filter.trim() !== '' || onlyUnmapped;

  useEffect(() => {
    if (copyOpen) copyRef.current?.focus();
  }, [copyOpen]);

  // Al terminar de copiar se cierra el selector: el foco pasa al resultado en vez de perderse.
  useEffect(() => {
    if ((bulkNotice || bulkError) && document.activeElement === document.body) {
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [bulkNotice, bulkError]);

  const items: OverflowMenuItem[] = [
    {
      id: 'by-name',
      label: 'Mapear todas por nombre',
      help: 'Cada columna sin mapear, a la variable de su mismo nombre.',
      onSelect: mapAllByName,
    },
    ...(otherEditions.length > 0
      ? [
          {
            id: 'copy',
            label: 'Copiar de otra edición',
            help: 'El mapeo guardado de las columnas con el mismo nombre.',
            onSelect: () => setCopyOpen(true),
          },
        ]
      : []),
    {
      id: 'export',
      label: 'Exportar a CSV',
      help: 'Para editarlo en una hoja de cálculo y volver a importarlo.',
      onSelect: exportMappingCsv,
    },
    {
      id: 'import',
      label: 'Importar un CSV',
      help: 'Con las columnas que trae el exportado.',
      onSelect: () => fileRef.current?.click(),
    },
    { id: 'clear', label: 'Desmapear todas', onSelect: clearAll, danger: true },
  ];

  return (
    <div className="c-harmonizer-mapping__toolbar">
      <div className="c-harmonizer-mapping__filter">
        <div className="c-harmonizer-mapping__tool">
          <label htmlFor="mapping-filter">Buscar columna o variable</label>
          <input
            id="mapping-filter"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Nombre o descripción"
          />
        </div>
        <div className="c-harmonizer-mapping__check">
          <input
            id="mapping-only-unmapped"
            type="checkbox"
            checked={onlyUnmapped}
            onChange={(e) => setOnlyUnmapped(e.target.checked)}
          />
          <label htmlFor="mapping-only-unmapped">Solo sin mapear</label>
        </div>
        {canEdit ? (
          <div className="c-harmonizer-mapping__bulk">
            {codebook ? (
              <Button type="button" variant="secondary" size="small" onClick={completeWithCodebook}>
                Completar con el diccionario
              </Button>
            ) : null}
            <OverflowMenu
              label="Mapear varias"
              trigger="Mapear varias"
              size="small"
              items={items}
            />
            {/* Sisdai le pone `display` a los campos de archivo: `hidden` va en el contenedor. */}
            <span hidden>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                aria-label="Importar mapeo desde un archivo CSV"
                onChange={importMappingCsv}
              />
            </span>
          </div>
        ) : null}
        <p className="text-color-secondary c-harmonizer-mapping__filter-count" aria-live="polite">
          {filtering
            ? `Mostrando ${visibleRows.length.toLocaleString('es-MX')} de ${rows.length.toLocaleString('es-MX')} columnas`
            : ''}
        </p>
      </div>

      {copyOpen ? (
        <div className="c-harmonizer-mapping__tools-row">
          <div className="c-harmonizer-mapping__tool">
            <label htmlFor="mapping-copy">Copiar el mapeo guardado de</label>
            <select
              ref={copyRef}
              id="mapping-copy"
              value={copySource}
              onChange={(e) => setCopySource(e.target.value)}
            >
              <option value="">— Selecciona —</option>
              {otherEditions.map((e) => (
                <option key={e.id} value={e.id} disabled={e.mappedColumns === 0}>
                  {e.name} ({e.year}), {e.mappedColumns} mapeadas
                </option>
              ))}
            </select>
          </div>
          <div className="c-harmonizer-mapping__form-actions">
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={() => setCopyOpen(false)}
              disabled={copying}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="small"
              onClick={copyFromEdition}
              disabled={!copySource || copying}
            >
              {copying ? 'Copiando…' : 'Copiar'}
            </Button>
          </div>
        </div>
      ) : null}

      {bulkError ? (
        <p ref={resultRef} tabIndex={-1} className="c-harmonizer-mapping__error" role="alert">
          {bulkError}
        </p>
      ) : bulkNotice ? (
        <p
          ref={resultRef}
          tabIndex={-1}
          className="c-harmonizer-mapping__bulk-notice"
          role="status"
        >
          {bulkNotice}
        </p>
      ) : null}
    </div>
  );
}
