import type { HTMLAttributes } from 'react';

export interface TableScrollProps extends HTMLAttributes<HTMLDivElement> {
  /** Spoken name of the region, e.g. "Variables canónicas". */
  label: string;
}

/**
 * Horizontally scrollable wrapper for wide tables. It is a named, focusable region so keyboard users can scroll it with
 * the arrow keys even when the table has no links or inputs (WCAG 2.1.1).
 */
export function TableScroll({ label, className = '', children, ...rest }: TableScrollProps) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={['container-table', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
