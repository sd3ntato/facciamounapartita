import { COUNTS, type Play, type Totals, ZONES } from '../studying.ts';
import { DEVICES } from '../visiting.ts';
import { below, oneOf, record } from './fields.ts';
import { DETAIL, LONGEST, PAGE, text, VIEW } from './visits.ts';

function totals<Name extends string>(value: unknown, names: readonly Name[]): Totals<Name> {
  const given = record(value);
  return Object.fromEntries(names.map(name => [name, below(given[name], LONGEST)])) as Totals<Name>;
}

export function played(value: unknown): Play {
  const body = record(value);
  return {
    id: text(body.id, VIEW),
    view: text(body.view, VIEW),
    page: text(body.page, PAGE),
    device: oneOf(body.device, DEVICES),
    counts: totals(body.counts, COUNTS),
    taps: totals(body.taps, ZONES),
    empty: totals(body.empty, ZONES),
    hover: totals(body.hover, ZONES),
    last: text(body.last, DETAIL),
    refusal: text(body.refusal, DETAIL),
    score: text(body.score, DETAIL),
  };
}
