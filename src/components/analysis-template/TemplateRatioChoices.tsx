import { useId } from 'react';
import type { Criterion, Multiplier, TemplateListing } from '../../core/models/analysis-template.model';
import { choosePreset, chosenPreset, type RatioChoices } from '../../core/utils/template-ratio';
import { TemplateConditionBuilder } from './TemplateConditionBuilder';

const MULTIPLIERS: Multiplier[] = [100, 1000];

/**
 * What a ratio divides: one with a name, already written, or the user's own two parts. Then the
 * population it is about and whether it reads per 100 or per 1000.
 */
export function TemplateRatioChoices({
  template,
  criteria,
  ratio,
  onChange,
}: {
  template: TemplateListing;
  criteria: Criterion[];
  ratio: RatioChoices;
  onChange: (change: (current: RatioChoices) => RatioChoices) => void;
}) {
  const id = useId();
  const presets = template.presets ?? [];
  const preset = chosenPreset(template, ratio);
  const takesCriterion = !preset || preset.takesCriterion;
  const criterion = criteria.find((c) => c.id === ratio.criterion);

  return (
    <>
      <div className="c-analysis-template__field">
        <label className="c-analysis-template__label" htmlFor={`${id}-preset`}>
          Razón
        </label>
        <select
          id={`${id}-preset`}
          value={ratio.preset}
          onChange={(e) => onChange((current) => choosePreset(template, current, e.target.value))}
        >
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
          <option value="">Armar otra razón</option>
        </select>
        <p className="c-analysis-template__help">
          {preset?.definition ?? 'Elige a quiénes comparas y contra quiénes. Por ejemplo, personas de 80 años y más por cada 100 de 15 a 64.'}
        </p>
      </div>

      {preset ? null : (
        <div className="c-analysis-template__field">
          <label className="c-analysis-template__label" htmlFor={`${id}-name`}>
            Nombre de la razón (opcional)
          </label>
          {/* Kept on leaving the field: each change calculates again. */}
          <input
            id={`${id}-name`}
            type="text"
            maxLength={200}
            defaultValue={ratio.name}
            onBlur={(e) => {
              const name = e.target.value;
              onChange((current) => (current.name === name ? current : { ...current, name }));
            }}
          />
          <p className="c-analysis-template__help">Es el título del resultado. Sin nombre, se escribe con las dos partes.</p>
        </div>
      )}

      {preset
        ? null
        : (['numerator', 'denominator'] as const).map((side) => {
            const input = template.inputs.find((i) => i.name === side);
            return (
              <fieldset key={side} className="c-analysis-template__fieldset">
                <legend className="c-analysis-template__label">{input?.label}</legend>
                <p className="c-analysis-template__help">{input?.help}</p>
                <TemplateConditionBuilder
                  variables={input?.variables ?? []}
                  conditions={ratio[side]}
                  max={input?.multiple?.max ?? 3}
                  addLabel={ratio[side].length > 0 ? 'Agregar otra condición' : 'Agregar una condición'}
                  onAdd={(c) => onChange((current) => ({ ...current, [side]: [...current[side], c] }))}
                  onRemove={(c) =>
                    onChange((current) => ({ ...current, [side]: current[side].filter((o) => o !== c) }))
                  }
                />
              </fieldset>
            );
          })}

      {takesCriterion && criteria.length > 0 ? (
        <div className="c-analysis-template__field">
          <label className="c-analysis-template__label" htmlFor={`${id}-criterion`}>
            Población
          </label>
          <select
            id={`${id}-criterion`}
            value={ratio.criterion}
            onChange={(e) =>
              onChange((current) => ({ ...current, criterion: e.target.value as RatioChoices['criterion'] }))
            }
          >
            <option value="">Toda la población</option>
            {criteria.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <p className="c-analysis-template__help">
            {criterion
              ? `Las dos partes cuentan sólo a esa población${criterion.universe ? ` (${criterion.universe})` : ''}.`
              : 'Puedes limitar las dos partes a la población indígena, con una de sus definiciones.'}
          </p>
        </div>
      ) : null}

      <div className="c-analysis-template__field">
        <label className="c-analysis-template__label" htmlFor={`${id}-multiplier`}>
          Se muestra
        </label>
        <select
          id={`${id}-multiplier`}
          value={ratio.multiplier}
          onChange={(e) => onChange((current) => ({ ...current, multiplier: Number(e.target.value) as Multiplier }))}
        >
          {MULTIPLIERS.map((m) => (
            <option key={m} value={m}>
              Por cada {m}
            </option>
          ))}
        </select>
        <p className="c-analysis-template__help">Sólo cambia cómo se lee la cifra, no su precisión.</p>
      </div>
    </>
  );
}
