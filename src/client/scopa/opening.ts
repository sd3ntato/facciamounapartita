import { DECK } from '../../game/neapolitan.ts';
import { called, told } from '../../game/advice.ts';
import { decide } from '../../scopa/decide.ts';
import { TARGET } from '../../scopa/score.ts';
import type { ScopaName } from '../../scopa/state.ts';
import { dismissible } from '../dismissing.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { renderBoard } from './board.ts';
import { choose, giveUp, laying, play, playable, settling, takeBack } from './laying.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { scopaTable } from './tables.ts';
import { weight } from './weight.ts';

export function openScopa(game: ScopaName): void {
  element('choice', HTMLElement).addEventListener('click', event => { if (settling()) event.stopPropagation(); }, { capture: true });
  element('options', HTMLElement).addEventListener('click', event => {
    const index = [...element('options', HTMLElement).children].findIndex(option => event.target instanceof Node && option.contains(event.target));
    if (index >= 0) choose(index);
  });
  element('undo', HTMLButtonElement).addEventListener('click', giveUp);
  dismissible(() => laying.choice !== null && !settling(), '#choice', giveUp);

  openPage({
    game,
    paired: true,
    lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
    leveled: true,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(() => playable() !== null, play),
    look: table => look(scopaTable(table)),
    arrive,
    rejected: takeBack,
    paint: (view, shown) => {
      const table = scopaTable(shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], laying.laid === null ? [] : [laying.laid.card], laying.choice?.card ?? null);
    },
    advise: (table, _, naming) => {
      const { card, take } = decide(scopaTable(table));
      return told(`gioca ${naming(card)}${take.length === 0 ? '' : ` e prendi ${called(take, naming)}`}`, [card, ...take]);
    },
    note: (view, table) => note(view, scopaTable(table)),
    reached: (before, after, view) => reachedByHands(scopaTable(before), scopaTable(after), view, ''),
  });
}
