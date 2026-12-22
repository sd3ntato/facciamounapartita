import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { FLIGHT, type Launch, launchAll } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { viewOf } from '../tables.ts';
import { type Changes, changes, dealt } from './changes.ts';
import { keepChosen, laying } from './laying.ts';
import { look } from './look.ts';

const DEAL = 1300;
const STAGGER = 40;

function ownCard(id: number): string {
  return `#hand [data-card="${String(id)}"]`;
}

function lastOf(seat: number, cards: number, fresh: number): string[] {
  return Array.from({ length: fresh }, (_, index) => `.seats [data-seat="${String(seat)}"] .back:nth-child(${String(cards - fresh + index + 1)})`);
}

function moving(old: TableView, now: TableView, change: Changes, you: number | null): () => void {
  const { seat, drew, took, laid, discarded, reached } = change;
  const own = seat === you;
  const from = (id: number): DOMRect => laying.sent.get(id) ?? (own ? measured(ownCard(id)) : handOf(seat));
  const received = own ? now.hand?.filter(id => old.hand?.includes(id) === false) ?? [] : [];
  const into = (fresh: number): string[] => (own ? received.map(ownCard) : lastOf(seat, now.players[seat]?.cards ?? 0, fresh));
  const launches: Launch[] = [
    ...laid.map(id => ({ selector: `#melds [data-card="${String(id)}"]`, from: from(id), delay: 0 })),
    ...discarded === null ? [] : [{ selector: `#pile [data-card="${String(discarded)}"]`, from: from(discarded), delay: 0 }],
  ];
  if (drew) launches.push(...into(1).map(selector => ({ selector, from: measured('#stock .back'), delay: 0 })));
  const lying = took.map(id => measured(`#pile [data-card="${String(id)}"]`));
  if (took.length > 0) launches.push(...into(took.length).map((selector, index) => ({ selector, from: lying[own ? took.indexOf(received[index] ?? 0) : index] ?? null, delay: index * STAGGER / 2 })));
  if (reached) {
    const pot = measured('#pots .back');
    launches.push(...into(now.players[seat]?.cards ?? 0).map((selector, index) => ({ selector, from: pot, delay: FLIGHT + index * STAGGER })));
  }
  return () => {
    const wait = waiting();
    launchAll(launches.map(one => ({ ...one, delay: wait + one.delay })));
    if (drew || took.length > 0) sound(['draw'], wait);
    if (laid.length > 0) sound(['meld'], wait + FLIGHT);
    if (discarded !== null) sound(['discard'], wait + FLIGHT);
    if (reached) sound(['draw'], wait + FLIGHT);
    if (launches.length > 0) hold(wait + FLIGHT);
  };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { table: now, you } = viewOf('burraco', shown);
  const old = continuous === null ? null : viewOf('burraco', continuous).table;
  const fresh = dealt(last === null ? null : viewOf('burraco', last).table, now);
  const change = changes(old, now);
  const move = old === null || now === null || change === null ? null : moving(old, now, change, you);
  if (fresh || change?.reached === true) store.arranged = null;
  if (change?.drew === true && change.seat === you) store.drawn = { card: now?.hand?.find(id => old?.hand?.includes(id) === false) ?? null, moved: false };
  else if (now?.turn !== you) store.drawn = null;
  keepChosen(now);
  return () => {
    if (fresh && now !== null) deal(now, you, now.pile.map(id => `#pile [data-card="${String(id)}"]`), DEAL, 0);
    move?.();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
