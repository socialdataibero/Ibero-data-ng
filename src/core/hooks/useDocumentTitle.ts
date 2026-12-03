import { useEffect } from 'react';

const APP_NAME = 'Ibero Data MX';

/** Names the browser tab after the current page so tabs, history and screen readers can tell pages apart. */
export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    const page = title?.trim();
    document.title = page ? `${page} · ${APP_NAME}` : APP_NAME;
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
