import type { ReactNode } from 'react';

/** A rule of the universe: a numeric variable of the survey and its minimum. */
export function MinimumRuleField({
  id,
  label,
  none,
  variable,
  min,
  placeholder,
  options,
  disabled,
  onVariable,
  onMin,
  children,
}: {
  id: string;
  label: string;
  /** Text of the option without a rule. */
  none: string;
  variable: string;
  min: string;
  placeholder: string;
  options: { name: string; label: string }[];
  disabled: boolean;
  onVariable: (value: string) => void;
  onMin: (value: string) => void;
  /** The help below the field. */
  children: ReactNode;
}) {
  return (
    <div className="c-harmonizer-variable__field">
      <label htmlFor={`${id}-variable`}>{label}</label>
      <div className="c-harmonizer-variable__inline">
        <select
          id={`${id}-variable`}
          value={variable}
          disabled={disabled}
          aria-describedby={`${id}-help`}
          onChange={(e) => onVariable(e.target.value)}
        >
          <option value="">{none}</option>
          {variable !== '' && !options.some((v) => v.name === variable) ? (
            <option value={variable}>{variable}</option>
          ) : null}
          {options.map((v) => (
            <option key={v.name} value={v.name}>
              {v.label}
            </option>
          ))}
        </select>
        {variable !== '' ? (
          <>
            <label htmlFor={`${id}-min`}>mayor o igual a</label>
            <input
              id={`${id}-min`}
              type="number"
              value={min}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => onMin(e.target.value)}
            />
          </>
        ) : null}
      </div>
      <p className="form-help" id={`${id}-help`}>
        {children}
      </p>
    </div>
  );
}
