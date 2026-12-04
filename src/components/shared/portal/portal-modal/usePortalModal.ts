import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type MouseEvent, type PointerEvent } from 'react';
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

  const onChange = (id: string, index: number) => {
    if (!isControlled) setInternalActive(id);
    onTabChange?.(id, index);
  };

  const activeTitleId = useMemo(() => {
    const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
    return active ? `${baseId}-title-${active.id}` : `${baseId}-title`;
  }, [activeId, tabs, baseId]);

  return { baseId, dialogRef, activeId, close, onCancel, onPointerDownDialog, onClickDialog, onChange, activeTitleId };
}
