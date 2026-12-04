import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import type { PortalModalTab } from './PortalModal';

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;

  // Native dialogs report backdrop events on the dialog element itself.
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  const { clientX, clientY } = event;
  return clientX < left || clientX >= right || clientY < top || clientY >= bottom;
}

export function usePortalModal({
  open,
  onClose,
  tabs,
  activeIdProp,
  initialActive,
  onTabChange,
  idProp,
}: {
  open: boolean;
  onClose?: () => void;
  tabs: PortalModalTab[];
  activeIdProp?: string;
  initialActive?: string;
  onTabChange?: (id: string, index: number) => void;
  idProp?: string;
}) {
  const autoId = useId().replace(/:/g, '');
  const baseId = idProp || `modal-${autoId}`;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerStartedOnBackdrop = useRef(false);
  const isControlled = activeIdProp !== undefined;

  const firstId = tabs[0]?.id ?? '';
  const [internalActive, setInternalActive] = useState(() => initialActive || firstId);
  const activeId = isControlled ? activeIdProp : internalActive;

  useEffect(() => {
    pointerStartedOnBackdrop.current = false;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
      document.body.classList.add('overflow-hidden');
    } else if (dialog.open) {
      dialog.close();
      document.body.classList.remove('overflow-hidden');
    }

    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [open]);

  const close = () => {
    onClose?.();
  };

  const onCancel = (event: FormEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const onPointerDownDialog = (event: PointerEvent<HTMLDialogElement>) => {
    pointerStartedOnBackdrop.current = isBackdrop(event);
  };

  const onClickDialog = (event: MouseEvent<HTMLDialogElement>) => {
    const startedOnBackdrop = pointerStartedOnBackdrop.current;
    pointerStartedOnBackdrop.current = false;
    if (startedOnBackdrop && isBackdrop(event)) close();
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;

    const dialog = event.currentTarget;
    const stops = Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]',
    )).filter((element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      !element.closest('[inert]') &&
      element.checkVisibility({ visibilityProperty: true }),
    );
    const first = stops[0];
    const last = stops.at(-1);
    const boundary = event.shiftKey ? first : last;
    const destination = event.shiftKey ? last : first;
    if (destination && dialog.ownerDocument.activeElement === boundary) {
      event.preventDefault();
      destination.focus();
    }
  };

  const onChange = (id: string, index: number) => {
    if (!isControlled) setInternalActive(id);
    onTabChange?.(id, index);
  };

  const activeTitleId = useMemo(() => {
    const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
    return active ? `${baseId}-title-${active.id}` : `${baseId}-title`;
  }, [activeId, tabs, baseId]);

  return { baseId, dialogRef, activeId, close, onCancel, onPointerDownDialog, onClickDialog, onChange, activeTitleId, onTabKeyDown };
}
