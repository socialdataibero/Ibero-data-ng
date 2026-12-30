import { useId, useRef, useState } from 'react';
import { Button } from 'sectei-library';
import type { ConditionInput, ConditionVariable } from '../../core/models/analysis-template.model';
import {
  conditionKey,
  conditionLabel,
  readRanges,
  type RangeDraft,
} from '../../core/utils/template-conditions';
import { Choice } from './TemplateChoice';

const NO_RANGE: RangeDraft = { from: '', to: '' };

/** Conditions written with the values of a variable or with ranges of a measure, and the ones made. */
export function TemplateConditionBuilder({
  variables,
  conditions,
  max,
  addLabel = 'Armar otra condición',
  onAdd,
  onRemove,
}: {
  variables: ConditionVariable[];
  conditions: ConditionInput[];
  max: number;
  addLabel?: string;
  onAdd: (condition: ConditionInput) => void;
  onRemove: (condition: ConditionInput) => void;
}) {
  const id = useId();
  const select = useRef<HTMLSelectElement>(null);
  const [column, setColumn] = useState('');
  const [values, setValues] = useState<string[]>([]);
  const [ranges, setRanges] = useState<RangeDraft[]>([NO_RANGE]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');

  const variable = variables.find((v) => v.column === column);
  const made = conditions.filter((c) => typeof c !== 'string');
  const full = conditions.length >= max;

  const start = (next: string) => {
    setColumn(next);
    setValues([]);
    setRanges([NO_RANGE]);
    setName('');
    setError('');
    setAdded('');
  };

  const add = () => {
    if (!variable) return;
    const etiqueta = name.trim() ? { etiqueta: name.trim() } : {};
    let condition: ConditionInput;
    if (variable.role === 'measure') {
      const read = readRanges(ranges);
      if ('error' in read) return setError(read.error);
      condition = { variable: column, rangos: read.ranges, ...etiqueta };
    } else {
      if (values.length === 0) return setError('Elige al menos un valor.');
      condition = { variable: column, valores: values, ...etiqueta };
    }
    if (conditions.some((c) => conditionKey(c) === conditionKey(condition)))
      return setError('Esa condición ya está en el análisis.');
    onAdd(condition);
    start('');
    setAdded(`Se agregó «${conditionLabel(condition, variables)}».`);
    select.current?.focus();
  };

  const setRange = (index: number, change: Partial<RangeDraft>) => {
    setError('');
    setRanges((all) => all.map((r, i) => (i === index ? { ...r, ...change } : r)));
  };

  if (variables.length === 0) return null;
  return (
    <div className="c-analysis-template__builder">
      {made.length > 0 ? (
        <ul className="c-analysis-template__made" aria-label="Condiciones armadas">
          {made.map((c) => {
            const label = conditionLabel(c, variables);
            return (
              <li key={conditionKey(c)}>
                <span>{label}</span>
                <button
                  type="button"
                  className="c-analysis-template__link"
                  aria-label={`Quitar ${label}`}
                  onClick={() => {
                    onRemove(c);
                    setAdded('');
                    select.current?.focus();
                  }}
                >
                  Quitar
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <label className="c-analysis-template__label" htmlFor={`${id}-variable`}>
        {addLabel}
      </label>
      <select ref={select} id={`${id}-variable`} value={column} onChange={(e) => start(e.target.value)}>
        <option value="">Elige una variable</option>
        {variables.map((v) => (
          <option key={v.column} value={v.column}>
            {v.label}
          </option>
        ))}
      </select>
      <p className="c-analysis-template__help" role="status">
        {added || 'Por ejemplo, edad de 60 años y más, o escolaridad media superior o superior.'}
      </p>

      {variable ? (
        <div className="c-analysis-template__draft">
          {variable.universe ? <p className="c-analysis-template__help">{variable.universe}</p> : null}
          {variable.role === 'measure' ? (
            <>
              {ranges.map((range, i) => (
                <div className="c-analysis-template__range" key={i} role="group" aria-label={`Rango ${i + 1}`}>
                  {(['from', 'to'] as const).map((side) => (
                    <div key={side}>
                      <label htmlFor={`${id}-${side}-${i}`}>
                        {side === 'from' ? 'Desde' : 'Hasta'}
                        {variable.unit ? ` (${variable.unit})` : ''}
                      </label>
                      <input
                        id={`${id}-${side}-${i}`}
                        type="text"
                        inputMode="numeric"
                        value={range[side]}
                        placeholder="Sin límite"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${id}-error` : undefined}
                        onChange={(e) => setRange(i, { [side]: e.target.value })}
                      />
                    </div>
                  ))}
                  {ranges.length > 1 ? (
                    <button
                      type="button"
                      className="c-analysis-template__link"
                      aria-label={`Quitar el rango ${i + 1}`}
                      onClick={() => setRanges((all) => all.filter((_, j) => j !== i))}
                    >
                      Quitar
                    </button>
                  ) : null}
                </div>
              ))}
              <p className="c-analysis-template__help">Los dos límites cuentan. Deja uno vacío si no hay límite.</p>
              <button
                type="button"
                className="c-analysis-template__link"
                onClick={() => setRanges((all) => [...all, NO_RANGE])}
              >
                Agregar otro rango
              </button>
            </>
          ) : (
            <div className="c-analysis-template__values" role="group" aria-label={`Valores de ${variable.label}`}>
              {variable.categories.map((c) => (
                <Choice
                  key={c.code}
                  type="checkbox"
                  checked={values.includes(c.code)}
                  onChange={(on) => {
                    setError('');
                    setValues((all) => (on ? [...all, c.code] : all.filter((v) => v !== c.code)));
                  }}
                >
                  {c.label}
                </Choice>
              ))}
            </div>
          )}
          <label htmlFor={`${id}-name`}>Nombre (opcional)</label>
          <input
            id={`${id}-name`}
            type="text"
            maxLength={200}
            value={name}
            placeholder="Por ejemplo, personas mayores"
            onChange={(e) => setName(e.target.value)}
          />
          {error ? (
            <p id={`${id}-error`} className="c-analysis-template__error" role="alert">
              {error}
            </p>
          ) : null}
          {full ? (
            <p className="c-analysis-template__help">Ya hay {max} condiciones: quita una para agregar otra.</p>
          ) : null}
          <Button type="button" variant="secondary" disabled={full} onClick={add}>
            Agregar condición
          </Button>
        </div>
      ) : null}
    </div>
  );
}
