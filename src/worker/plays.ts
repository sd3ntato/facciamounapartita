import { below, list, oneOf, record, text } from '../fields.ts';
import { COUNTS, MOST_ATTEMPTS, MOST_REASONS, type Play, type Totals, ZONES } from '../studying.ts';
import { DEVICES } from '../visiting.ts';
import { invalid } from '../game/errors.ts';
import { DETAIL, LONGEST, PAGE, VIEW } from './visits.ts';

function totals<Name extends string>(value: unknown, names: readonly Name[]): Totals<Name> {
  const given = record(value);
  return Object.fromEntries(names.map(name => [name, below(given[name], LONGEST)])) as Totals<Name>;
}

function reasons(value: unknown): Totals<string> {
  const given = Object.entries(record(value));
  if (given.length > MOST_REASONS) throw invalid();
  return Object.fromEntries(given.map(([reason, times]) => [text(reason, DETAIL), below(times, LONGEST)]));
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
    refusals: reasons(body.refusals),
    attempts: list(body.attempts, MOST_ATTEMPTS, attempt => text(attempt, DETAIL)),
    score: text(body.score, DETAIL),
  };
}
