import { useId } from 'react';
import type { Criterion, CriterionId, GapMode, TemplateListing } from '../../core/models/analysis-template.model';
import {
  chooseSide,
  chooseSource,
  chosenGap,
  gapCategories,
  gapInput,
  swapSides,
  usedElsewhere,
  type GapChoices,
} from '../../core/utils/template-gap';
import { TemplateConditionBuilder } from './TemplateConditionBuilder';
import { NotInEditionOptions } from './TemplateNotInEdition';

const TAKEN = ' (ya se usa en este análisis)';

/**
 * What a gap compares: one with a name, already written, or the user's own: a proportion or a mean,
 * between two groups or of each category against the total, in a population.
 */
export function TemplateGapChoices({
  template,
  criteria,
  gap,
  originOf,
  onChange,
}: {
  template: TemplateListing;
  criteria: Criterion[];
  gap: GapChoices;
  originOf: (column: string) => string;
  onChange: (change: (current: GapChoices) => GapChoices) => void;
}) {
  const id = useId();
  const presets = template.gaps ?? [];
  const preset = chosenGap(template, gap);
  const conditions = gapInput(template, 'conditions');
  const measures = gapInput(template, 'measure')?.options ?? [];
  const compared = gapInput(template, 'compare');
  const categories = gapCategories(template, gap.source, criteria);
  const taken = (part: 'figure' | 'groups' | 'population', columns: string[]) =>
    usedElsewhere(gap, part, columns, criteria, originOf);

  return (
    <>
      <div className="c-analysis-template__field">
        <label className="c-analysis-template__label" htmlFor={`${id}-preset`}>
          Brecha
        </label>
        <select
          id={`${id}-preset`}
          value={gap.preset}
          onChange={(e) => onChange((current) => ({ ...current, preset: e.target.value }))}
        >
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
          <option value="">Armar otra brecha</option>
        </select>
        <p className="c-analysis-template__help">
          {preset?.definition ?? 'Elige qué se compara y entre quiénes. Por ejemplo, la edad promedio de mujeres y hombres.'}
        </p>
      </div>

      {preset ? null : (
        <>
          <div className="c-analysis-template__field">
            <label className="c-analysis-template__label" htmlFor={`${id}-of`}>
              Qué se compara
            </label>
            <select
              id={`${id}-of`}
              value={gap.of}
              onChange={(e) => onChange((current) => ({ ...current, of: e.target.value as GapChoices['of'] }))}
            >
              <option value="proportion">Una proporción: la parte que cumple una condición</option>
              <option value="mean" disabled={measures.length === 0}>
                Un promedio
              </option>
            </select>
          </div>

          {gap.of === 'mean' ? (
            <div className="c-analysis-template__field">
              <label className="c-analysis-template__label" htmlFor={`${id}-measure`}>
                Medida
              </label>
              <select
                id={`${id}-measure`}
                value={gap.measure}
                onChange={(e) => onChange((current) => ({ ...current, measure: e.target.value }))}
              >
                {measures.map((o) => (
                  <option key={o.column} value={o.column} disabled={taken('figure', [o.column])}>
                    {o.label}
                    {taken('figure', [o.column]) ? TAKEN : ''}
                  </option>
                ))}
                <NotInEditionOptions input={gapInput(template, 'measure')} />
              </select>
            </div>
          ) : (
            <fieldset className="c-analysis-template__fieldset">
              <legend className="c-analysis-template__label">{conditions?.label}</legend>
              <p className="c-analysis-template__help">{conditions?.help}</p>
              {gap.conditions.length > 0 && typeof gap.conditions[0] === 'string' ? (
                <ul className="c-analysis-template__made" aria-label="Condición elegida">
                  <li>
                    <span>{conditions?.options.find((o) => o.column === gap.conditions[0])?.yes?.label ?? gap.conditions[0]}</span>
                    <button
                      type="button"
                      className="c-analysis-template__link"
                      onClick={() => onChange((current) => ({ ...current, conditions: [] }))}
                    >
                      Cambiar
                    </button>
                  </li>
                </ul>
              ) : null}
              {gap.conditions.length === 0 || typeof gap.conditions[0] !== 'string' ? (
                <TemplateConditionBuilder
                  variables={(conditions?.variables ?? []).filter((v) => !taken('figure', [v.column]))}
                  conditions={gap.conditions}
                  max={1}
                  addLabel="Armar la condición"
                  onAdd={(c) => onChange((current) => ({ ...current, conditions: [c] }))}
                  onRemove={() => onChange((current) => ({ ...current, conditions: [] }))}
                />
              ) : null}
            </fieldset>
          )}

          <div className="c-analysis-template__field">
            <label className="c-analysis-template__label" htmlFor={`${id}-mode`}>
              Entre quiénes
            </label>
            <select
              id={`${id}-mode`}
              value={gap.mode}
              onChange={(e) => onChange((current) => ({ ...current, mode: e.target.value as GapMode }))}
            >
              <option value="pair">Dos grupos entre sí</option>
              <option value="reference">Cada categoría del grupo frente al total</option>
            </select>
            <p className="c-analysis-template__help">
              {gap.mode === 'pair'
                ? 'A frente a B. La diferencia es A menos B.'
                : 'Por ejemplo, cada entidad frente al país. Las categorías son las de «Grupo».'}
            </p>
          </div>

          {gap.mode === 'pair' ? (
            <fieldset className="c-analysis-template__fieldset">
              <legend className="c-analysis-template__label">Los dos grupos</legend>
              <label htmlFor={`${id}-source`}>Salen de</label>
              <select
                id={`${id}-source`}
                value={gap.source}
                onChange={(e) => onChange((current) => chooseSource(current, e.target.value, template, criteria))}
              >
                <option value="">Elige una variable</option>
                {criteria.length > 0 ? (
                  <optgroup label="Población indígena frente al resto">
                    {criteria.map((c) => (
                      <option key={c.id} value={`criterion:${c.id}`} disabled={taken('groups', c.sources)}>
                        {c.label}
                        {taken('groups', c.sources) ? TAKEN : ''}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                <optgroup label="Variables">
                  {(compared?.variables ?? []).map((v) => (
                    <option key={v.column} value={`variable:${v.column}`} disabled={taken('groups', [v.column])}>
                      {v.label}
                      {taken('groups', [v.column]) ? TAKEN : ''}
                    </option>
                  ))}
                  <NotInEditionOptions input={compared} />
                </optgroup>
              </select>
              {categories.length > 1 ? (
                <div className="c-analysis-template__range" role="group" aria-label="Grupos A y B">
                  {(['a', 'b'] as const).map((side) => (
                    <div key={side}>
                      <label htmlFor={`${id}-${side}`}>Grupo {side.toUpperCase()}</label>
                      <select
                        id={`${id}-${side}`}
                        value={gap[side]}
                        onChange={(e) => onChange((current) => chooseSide(current, side, e.target.value))}
                      >
                        {categories.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  <button type="button" className="c-analysis-template__link" onClick={() => onChange(swapSides)}>
                    Invertir
                  </button>
                </div>
              ) : null}
            </fieldset>
          ) : null}

          {criteria.length > 0 ? (
            <div className="c-analysis-template__field">
              <label className="c-analysis-template__label" htmlFor={`${id}-criterion`}>
                Población
              </label>
              <select
                id={`${id}-criterion`}
                value={gap.criterion}
                onChange={(e) =>
                  onChange((current) => ({ ...current, criterion: e.target.value as CriterionId | '' }))
                }
              >
                <option value="">Toda la población</option>
                {criteria.map((c) => (
                  <option key={c.id} value={c.id} disabled={taken('population', c.sources)}>
                    {c.label}
                    {taken('population', c.sources) ? TAKEN : ''}
                  </option>
                ))}
              </select>
              <p className="c-analysis-template__help">
                Puedes comparar sólo dentro de la población indígena, con una de sus definiciones.
              </p>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
