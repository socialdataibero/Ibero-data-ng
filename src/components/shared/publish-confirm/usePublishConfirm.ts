import { useCallback, useRef, useState, type ReactNode } from 'react';

/** Algo que quedará a la vista de cualquiera: un archivo, un análisis. */
export interface PublishItem {
  id: string;
  name: string;
  /** Tamaño u otro dato que ayude a reconocerlo. */
  detail?: string;
}

/** Lo que pregunta el diálogo antes de publicar. */
export interface PublishRequest {
  title: string;
  /** Qué se publica y para quién. */
  intro: ReactNode;
  /** Listas con encabezado; una lista vacía no se muestra. */
  groups: { label: string; items: PublishItem[] }[];
  /** Nota al final, por ejemplo lo que pasará con lo que se suba después. */
  note?: ReactNode;
  confirmLabel: string;
}

/**
 * Pregunta antes de publicar. `ask` abre el diálogo y se resuelve con `true` si la persona
 * confirma o `false` si cancela; quien llama solo guarda cuando es `true`.
 */
export function usePublishConfirm() {
  const [request, setRequest] = useState<PublishRequest | null>(null);
  const resolver = useRef<((confirmed: boolean) => void) | null>(null);

  const ask = useCallback(
    (next: PublishRequest) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setRequest(next);
      }),
    [],
  );

  const answer = useCallback((confirmed: boolean) => {
    resolver.current?.(confirmed);
    resolver.current = null;
    setRequest(null);
  }, []);

  return {
    ask,
    dialog: {
      request,
      onConfirm: () => answer(true),
      onCancel: () => answer(false),
    },
  };
}
