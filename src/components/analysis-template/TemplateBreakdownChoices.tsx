import type { TemplateInput } from '../../core/models/analysis-template.model';
import type { Choices } from './useAnalysisTemplate';
import { Choice } from './TemplateChoice';
import { NotInEditionChoices } from './TemplateNotInEdition';

export function TemplateBreakdownChoices({
  input,
  choices,
  main,
  originOf,
  onToggle,
}: {
  input?: TemplateInput;
  choices: Choices;
  /** The variables of the figure itself. */
  main: string[];
  originOf: (column: string) => string;
  onToggle: (column: string) => void;
}) {
  if (!input) return null;
  const max = input.multiple?.max ?? 1;
  const used = new Set([...main, choices.group].map(originOf));
  return (
    <fieldset className="c-analysis-template__fieldset">
      <legend className="c-analysis-template__label">Cruzar por (opcional)</legend>
      <p className="c-analysis-template__help">Elige como máximo {max} {max === 1 ? 'cruce' : 'cruces'}.</p>
      {input.options.map((option) => {
        const checked = choices.breakdowns.includes(option.column);
        const unavailable = used.has(originOf(option.column));
        return (
          <Choice
            key={option.column}
            type="checkbox"
            checked={checked}
            disabled={unavailable || (!checked && choices.breakdowns.length >= max)}
            onChange={() => onToggle(option.column)}
          >
            {option.label}
            {unavailable ? (
              <span className="c-analysis-template__muted"> (ya se usa en otra selección)</span>
            ) : null}
          </Choice>
        );
      })}
      <NotInEditionChoices input={input} />
    </fieldset>
  );
}
