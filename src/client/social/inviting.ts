import { GAMES, TITLES } from '../../game/kin.ts';
import { token } from '../../game/random.ts';
import { smallest } from '../../game/seating.ts';
import { slugOf } from '../../social.ts';
import { make } from '../dom.ts';
import { savePlan } from '../plan.ts';
import { tell } from '../visits.ts';
import { write } from './asking.ts';
import { button } from './parts.ts';
import { nothing } from './shapes.ts';

export function gameChoices(friend: string, own: string): HTMLElement {
  const choices = make('p', 'choices', '');
  choices.append(...GAMES.map(game => button(TITLES[game].toLowerCase(), `invita a ${game}`, async () => {
    const code = token();
    const size = smallest(game);
    await write('invite', { slug: slugOf(friend), game, code }, nothing);
    savePlan(code, { name: own, size, quick: false, bots: 0, level: 'easy' });
    tell('opened', `invite ${String(size)}`);
    location.assign(`/${game}#${code}`);
  })));
  return choices;
}
