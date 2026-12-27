import { GAMES, TITLES } from '../../game/kin.ts';
import { token } from '../../game/random.ts';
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
    await write('invite', { slug: slugOf(friend), game, code }, nothing);
    savePlan(code, { name: own, size: 2, quick: false, bots: 0, level: 'easy' });
    tell('opened', 'invite 2');
    location.assign(`/${game}#${code}`);
  })));
  return choices;
}
