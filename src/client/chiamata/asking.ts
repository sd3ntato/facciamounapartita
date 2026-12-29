import { LOWEST, raisedTo, ranksUnder, roomOver } from '../../chiamata/calling.ts';
import { type Play, RAISES } from '../../chiamata/moves.ts';
import type { TableView } from '../../chiamata/table.ts';
import { cardAt, rankName, suitName, SUITS } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { renderAnswers } from '../asking.ts';
import { make } from '../dom.ts';
import { theRank } from './names.ts';

function choices({ phase, best }: TableView): Play[] {
  if (phase === 'name') return SUITS.map(suit => ({ type: 'name', suit }));
  const room = roomOver(best);
  const calls = ranksUnder(best).map((rank): Play => ({ type: 'call', rank }));
  const raises = RAISES.filter(by => by <= room).map((by): Play => ({ type: 'raise', by }));
  return [{ type: 'pass' }, ...calls, ...raises];
}

function wordsFor(play: Play, { best, hand }: TableView): HTMLButtonElement {
  switch (play.type) {
    case 'pass': return make('button', '', 'passo');
    case 'call': {
      const button = make('button', 'rank', rankName(play.rank));
      button.setAttribute('aria-label', `chiama ${theRank(play.rank)}`);
      return button;
    }
    case 'raise': return make('button', 'rank', String(raisedTo(best, play.by)));
    case 'name': {
      const button = make('button', '', suitName(play.suit));
      if (best !== null && hand?.includes(cardAt(best.rank, play.suit)) === true) button.append(make('span', 'quiet small', ' da solo'));
      return button;
    }
    case 'throw': throw new Error('a card is thrown from the hand');
  }
}

export function renderCalls({ you }: AnyView, table: TableView): void {
  const { phase, turn, best } = table;
  const asked = (phase === 'call' || phase === 'name') && you !== null && turn === you;
  const question = phase === 'name' ? 'che seme?' : best?.rank === LOWEST ? 'a quanti punti sali?' : 'che carta chiami?';
  renderAnswers(question, asked ? choices(table).map(play => ({ button: wordsFor(play, table), choose: () => { answer(play); } })) : []);
}
