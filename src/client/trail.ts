import type { AnyTable, AnyView } from '../views.ts';

export interface Step {
  readonly seat: number;
  readonly played: number;
  readonly taker: number | null;
  readonly taken: number;
}

interface Taking {
  readonly seat: number;
  readonly cards: readonly number[];
}

const NEVER = -1;

const steps = new Map<number, Step>();

export function onTable(table: AnyTable): number[] {
  switch (table.game) {
    case 'briscola':
    case 'briscola-in-5':
    case 'marafone':
    case 'bestia':
    case 'tressette':
    case 'tressette-a-perdere':
    case 'terziglio':
    case 'peppa-tencia':
    case 'belote':
    case 'terziglio-bolognese':
    case 'tarocchino': return table.trick.map(({ card }) => card);
    case 'scopa':
    case 'scopa-a-15':
    case 'asso-piglia-tutto':
    case 'scopone-scientifico':
    case 'cirulla':
    case 'rubamazzo': return [...table.lying];
    case 'stoppa': return table.run.map(({ card }) => card);
    case 'sette-e-mezzo':
    case 'cucu':
    case 'dubito':
    case 'telesina':
    case 'zecchinetta':
    case 'trentuno':
    case 'uomo-nero':
    case 'asino':
    case 'la-fiera': return [];
    case 'machiavelli': return table.draft.flatMap(({ cards }) => cards);
    case 'canasta': return [...[...table.melds, ...table.draft].flatMap(({ cards }) => cards), ...table.discard === null ? [] : [table.discard]];
    case 'burraco':
    case 'pinella':
    case 'pinnacola': return [...[...table.melds, ...table.draft].flatMap(({ cards }) => cards), ...table.pile];
    case 'scala40':
    case 'ramino-pokerato':
    case 'ramino': return [...[...table.melds, ...table.draft].flatMap(({ cards }) => cards), ...[table.beneath, table.discard].filter(card => card !== null)];
  }
}

function layerOf(card: number, old: AnyTable, now: AnyTable): number {
  const laid = now.game === 'stoppa' ? now.run.find(thrown => thrown.card === card) : undefined;
  return laid?.seat ?? old.turn;
}

function takingOf(table: AnyTable): Taking | null {
  if ('take' in table) return table.take;
  return 'taker' in table && table.taker !== null ? { seat: table.taker, cards: onTable(table) } : null;
}

export function pileOf(table: AnyTable): readonly number[] {
  return table.game === 'burraco' || table.game === 'pinnacola' || table.game === 'pinella' ? table.pile : [];
}

function pickedUp(old: AnyTable, now: AnyTable): Taking | null {
  const left = pileOf(old).filter(card => !onTable(now).includes(card) && now.hand?.includes(card) !== true);
  return left.length === 0 ? null : { seat: old.turn, cards: left };
}

export function wentBack(before: AnyView, view: AnyView): boolean {
  return before.table?.outcome === null && before.past !== null && view.table !== null && view.past !== null && view.past < before.past;
}

export function follow(before: AnyView | null, { table, past }: AnyView): void {
  if (table === null || past === null || past < (before?.past ?? 0)) steps.clear();
  const old = before?.table ?? null;
  if (table === null || old === null || past === null) return;
  const known = new Set(onTable(old));
  for (const card of onTable(table)) if (!known.has(card)) steps.set(card, { seat: layerOf(card, old, table), played: past, taker: null, taken: NEVER });
  const taking = takingOf(table) ?? pickedUp(old, table);
  if (taking === null) return;
  for (const card of taking.cards) {
    const step = steps.get(card) ?? { seat: taking.seat, played: NEVER, taker: null, taken: NEVER };
    if (step.taker === null) steps.set(card, { ...step, taker: taking.seat, taken: past });
  }
}

export function undone(past: number): Map<number, Step> {
  const gone = new Map([...steps].filter(([, { played, taken }]) => played > past || taken > past));
  for (const [card, step] of gone) {
    if (step.played > past) steps.delete(card);
    else steps.set(card, { ...step, taker: null, taken: NEVER });
  }
  return gone;
}
