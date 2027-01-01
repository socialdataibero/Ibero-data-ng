import type { TemplateInput } from '../../core/models/analysis-template.model';
import { Choice } from './TemplateChoice';

const NOT_HERE = ' (no está en esta edición)';

/** Variables only other editions have, at the end of a list of checkboxes: shown, not offered. */
export function NotInEditionChoices({ input }: { input?: TemplateInput }) {
  return input?.notInEdition?.map((o) => (
    <Choice key={o.column} type="checkbox" checked={false} disabled onChange={() => {}}>
      {o.label}
      <span className="c-analysis-template__muted">{NOT_HERE}</span>
    </Choice>
  ));
}

/** The same at the end of a `<select>`. */
export function NotInEditionOptions({ input }: { input?: TemplateInput }) {
  return input?.notInEdition?.map((o) => (
    <option key={o.column} value={o.column} disabled>
      {o.label}
      {NOT_HERE}
    </option>
  ));
}
