import { card, isJoker } from '../../game/french.ts';
import { advise } from '../../pinnacola/advise.ts';
import { makeMeld } from '../../pinnacola/meld.ts';
import { targetOf } from '../../pinnacola/score.ts';
import type { Variant } from '../../pinnacola/variant.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { turnSpread, wireSpread } from '../laying/spread.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { weighing } from '../weighing.ts';
import { renderBoard } from './board.ts';
import { act, welcomed } from './intents.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { ownTable } from './tables.ts';

const DUEL = 2;
const PAIRS = 4;

function lengthOf(variant: Variant): string {
  const [duel, pairs] = [targetOf(variant, DUEL), targetOf(variant, PAIRS)];
  return duel === pairs ? `si arriva a ${String(pairs)} punti` : `si arriva a ${String(pairs)} punti a coppie, a ${String(duel)} in due`;
}

export function openPinnacola(variant: Variant): void {
  wireLaid(turnSpread);
  wireSpread('#fan');
  element('fan', HTMLElement).addEventListener('click', event => {
    const chosen = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-card]') : null;
    if (chosen !== null && mine()) send({ type: 'take', card: Number(chosen.dataset.card) });
  });
  openPage({
    game: variant.name,
    lengths: { quick: 'si gioca una mano sola', full: lengthOf(variant) },
    leveled: false,
    lesson: null,
    deck: variant.cards.map(card),
    picture,
    weight: weighing(isJoker),
    ...laidInput((index, id) => welcomed(variant, index, id), (id, target) => act(variant, id, target), cards => makeMeld(variant, cards)),
    look: table => look(ownTable(variant, table)),
    arrive: (shown, last, continuous) => arrive(variant, shown, last, continuous),
    paint: (view, shown) => {
      const table = ownTable(variant, shown);
      renderBoard(variant, table, mine(), view.you);
      renderOutcome(variant, view, table);
      renderHand(table.hand ?? [], stagedCards(), table.must);
    },
    advise: (shown, seat, naming) => advise(variant, { ...ownTable(variant, shown), draft: laying.staged }, seat, naming),
    note: (view, table) => note(view, ownTable(variant, table)),
    situation: (view, table) => situation(view, ownTable(variant, table)),
    reached: (before, after, view) => reachedByHands(ownTable(variant, before), ownTable(variant, after), view, closer(view, ownTable(variant, after).outcome?.closer ?? null)),
  });
}
