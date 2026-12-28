import { cardAt, LOWEST, ranksUnder, roomOver } from '../../chiamata/calling.ts';
import { type Play, RAISES } from '../../chiamata/moves.ts';
import type { TableView } from '../../chiamata/table.ts';
import { suitName, SUITS } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { element, make, show } from '../dom.ts';
import { renew } from '../renewing.ts';
import { numbered, rankName, theRank } from './names.ts';


let offered: readonly Play[] = [];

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
      const button = make('button', 'rank', numbered(play.rank) ? String(play.rank) : rankName(play.rank));
      button.setAttribute('aria-label', `chiama ${theRank(play.rank)}`);
      return button;
    }
    case 'raise': return make('button', 'rank', String((best?.points ?? 0) + play.by));
    case 'name': {
      const button = make('button', '', suitName(play.suit));
      if (best !== null && hand?.includes(cardAt(best.rank, play.suit)) === true) button.append(make('span', 'quiet small', ' da solo'));
      return button;
    }
    case 'throw': throw new Error('a card is thrown from the hand');
  }
}

function buttonFor(play: Play, at: number, table: TableView): HTMLButtonElement {
  const button = wordsFor(play, table);
  button.type = 'button';
  button.dataset.key = String(at);
  return button;
}

export function wireAnswers(): void {
  element('answers', HTMLElement).addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-key]') : null;
    const play = offered[Number(button?.dataset.key ?? -1)];
    if (play !== undefined) answer(play);
  });
}

export function renderAnswers({ you }: AnyView, table: TableView): void {
  const { phase, turn, best } = table;
  const asked = (phase === 'call' || phase === 'name') && you !== null && turn === you;
  show('asking', asked);
  offered = asked ? choices(table) : [];
  renew(element('answers', HTMLElement), offered.map((play, at) => buttonFor(play, at, table)));
  element('question', HTMLElement).textContent = phase === 'name' ? 'che seme?' : best?.rank === LOWEST ? 'a quanti punti sali?' : 'che carta chiami?';
}
