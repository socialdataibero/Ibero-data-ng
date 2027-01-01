import { useId } from 'react';
import type { Criterion, CriterionId, TemplateListing } from '../../core/models/analysis-template.model';
import {
  chooseCombinedPopulation,
  chosenCombination,
  nameCombined,
  toggleCombined,
  type CombinationChoices,
} from '../../core/utils/template-combinations';
import { conditionColumn } from '../../core/utils/template-conditions';
import { Choice } from './TemplateChoice';
import { NotInEditionChoices } from './TemplateNotInEdition';

/** What the combinations cross: a set with a name, or two to four yes/no variables inside a population. */
export function TemplateCombinationChoices({
  template,
  criteria,
  combination,
  onChange,
}: {
  template: TemplateListing;
  criteria: Criterion[];
  combination: CombinationChoices;
  onChange: (change: (current: CombinationChoices) => CombinationChoices) => void;
}) {
  const id = useId();
  const presets = template.combinations ?? [];
  const preset = chosenCombination(template, combination);
  const input = template.inputs.find((i) => i.name === 'conditions');
  const { min, max } = input?.multiple ?? { min: 2, max: 4 };
  const population = criteria.find((c) => c.id === (preset ?? combination).criterion);

  return (
    <>
      <div className="c-analysis-template__field">
        <label className="c-analysis-template__label" htmlFor={`${id}-preset`}>
          Combinaciones
        </label>
        <select
          id={`${id}-preset`}
          value={combination.preset}
          onChange={(e) => onChange((current) => ({ ...current, preset: e.target.value }))}
        >
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
          <option value="">Armar otras combinaciones</option>
        </select>
        <p className="c-analysis-template__help">{preset?.definition ?? input?.help}</p>
      </div>

      {preset ? null : (
        <>
          {criteria.length > 0 ? (
            <div className="c-analysis-template__field">
              <label className="c-analysis-template__label" htmlFor={`${id}-criterion`}>
                Población
              </label>
              <select
                id={`${id}-criterion`}
                value={combination.criterion}
                onChange={(e) =>
                  onChange((current) =>
                    chooseCombinedPopulation(current, e.target.value as CriterionId | '', criteria),
                  )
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
                {population
                  ? 'El 100% es esa población. Las preguntas que la definen ya no se pueden cruzar.'
                  : 'Puedes limitar el 100% a la población indígena, con una de sus definiciones.'}
              </p>
            </div>
          ) : null}

          <fieldset className="c-analysis-template__fieldset">
            <legend className="c-analysis-template__label">{input?.label}</legend>
            <p className="c-analysis-template__help">
              Elige de {min} a {max} preguntas. El nombre corto arma los grupos: «habla» da «Sólo habla».
            </p>
            {(input?.options ?? []).map((option) => {
              const chosen = combination.conditions.find((c) => conditionColumn(c) === option.column);
              const defines = population?.sources.includes(option.column) ?? false;
              const name = typeof chosen === 'object' ? (chosen.etiqueta ?? '') : '';
              return (
                <div key={option.column}>
                  <Choice
                    type="checkbox"
                    checked={!!chosen}
                    disabled={defines || (!chosen && combination.conditions.length >= max)}
                    onChange={() => onChange((current) => toggleCombined(current, option))}
                  >
                    {option.label}
                    {defines || option.universe ? (
                      <span className="c-analysis-template__muted">
                        {' '}
                        · {defines ? 'ya define la población' : option.universe}
                      </span>
                    ) : null}
                  </Choice>
                  {chosen ? (
                    <div className="c-analysis-template__combined-name">
                      <label htmlFor={`${id}-${option.column}`}>Nombre corto</label>
                      {/* Kept on leaving the field: each change calculates again. */}
                      <input
                        key={name}
                        id={`${id}-${option.column}`}
                        type="text"
                        maxLength={80}
                        defaultValue={name}
                        onBlur={(e) => {
                          const value = e.target.value;
                          if (value.trim() !== name) onChange((current) => nameCombined(current, option, value));
                          else e.target.value = name;
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
            <NotInEditionChoices input={input} />
          </fieldset>
        </>
      )}
    </>
  );
}
