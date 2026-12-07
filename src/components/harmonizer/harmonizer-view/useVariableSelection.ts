import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { SurveyHarmonizedView } from '../../../core/models/harmonizer.model';
import {
  hiddenFromSelection,
  hideAllButFirst,
  readPageDiffOnly,
  readPageSelection,
  shortestSelection,
  toggleHidden,
  unhide,
  visibleVariables,
  writePageSelection,
  type ViewSelection,
} from '../../../core/utils/variable-selection';

type CodeWarning = SurveyHarmonizedView['codeWarnings'][number];

/**
 * Las variables que muestra la vista por encuesta: las ocultas y el filtro «solo con
 * diferencias», guardados en la URL de la página (`hidden` o `vars`, la más corta, y `diff=1`).
 * Hasta que llega la primera respuesta no se conocen las variables de la encuesta: mientras,
 * se pide lo que traía la URL.
 */
export function useVariableSelection(available: string[] | null, codeWarnings: CodeWarning[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initial] = useState(() => readPageSelection(searchParams));
  const [hiddenState, setHiddenState] = useState<string[] | null>(null);
  const [diffOnly, setDiffOnly] = useState(() => readPageDiffOnly(searchParams));

  const hidden = useMemo(
    () => hiddenState ?? (available ? hiddenFromSelection(initial, available) : []),
    [hiddenState, available, initial],
  );
  const diffCounts = useMemo(
    () => new Map(codeWarnings.map((w) => [w.name, w.issueCount])),
    [codeWarnings],
  );
  const diffIds = useMemo(() => new Map(codeWarnings.map((w) => [w.name, w.id])), [codeWarnings]);
  const diffNames = useMemo(() => new Set(diffCounts.keys()), [diffCounts]);
  const diffActive = diffOnly && diffNames.size > 0;

  const visible = useMemo(
    () => (available ? visibleVariables(available, hidden, diffActive ? diffNames : null) : []),
    [available, hidden, diffActive, diffNames],
  );

  /** Lo que se manda a la API (vista, descargas, adjuntar). */
  const request: ViewSelection = useMemo(
    () => (available ? shortestSelection(available, visible) : initial),
    [available, visible, initial],
  );
  /**
   * Identifica las columnas pedidas: igual al de la respuesta (`responseKey`), así la primera
   * respuesta no se vuelve a pedir cuando ya se conocen las variables.
   */
  const requestKey = available
    ? visible.length === available.length
      ? ''
      : visible.join('\u0000')
    : `url:${JSON.stringify(initial)}`;

  const commit = useCallback(
    (nextHidden: string[], nextDiff: boolean) => {
      if (!available) return;
      setHiddenState(nextHidden);
      setDiffOnly(nextDiff);
      // En la URL va la selección sin el filtro de diferencias, que va aparte.
      const selection = shortestSelection(available, visibleVariables(available, nextHidden, null));
      setSearchParams((prev) => writePageSelection(prev, selection, nextDiff), { replace: true });
    },
    [available, setSearchParams],
  );

  const toggle = useCallback(
    (name: string) => {
      if (available) commit(toggleHidden(available, hidden, visible, name), diffOnly);
    },
    [available, hidden, visible, diffOnly, commit],
  );

  const reset = useCallback(() => commit([], false), [commit]);

  const hideAll = useCallback(() => {
    if (available) commit(hideAllButFirst(available, visible), diffOnly);
  }, [available, visible, diffOnly, commit]);

  /** «Ver solo esas»: las variables con diferencias, todas visibles. */
  const showDiffOnly = useCallback(
    () => commit(unhide(hidden, diffNames), true),
    [hidden, diffNames, commit],
  );

  const clearDiff = useCallback(() => commit(hidden, false), [hidden, commit]);

  return {
    hidden,
    visible,
    diffOnly: diffActive,
    diffCounts,
    diffIds,
    request,
    requestKey,
    toggle,
    reset,
    hideAll,
    showDiffOnly,
    clearDiff,
  };
}

/** La clave de lo que devolvió el servidor, comparable con `requestKey`. */
export function responseKey(view: SurveyHarmonizedView): string {
  return view.selected.length === 0 || view.selected.length === view.availableVariables.length
    ? ''
    : view.selected.join('\u0000');
}
