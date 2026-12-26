import { GAMES, isGame, TITLES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import type { Rated } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { read } from './asking.ts';
import { openSocial } from './opening.ts';
import { attempt, personLink } from './parts.ts';
import { rankingOf } from './shapes.ts';

let game: GameName = isGame(location.hash.slice(1)) ? location.hash.slice(1) as GameName : 'scala40';

function row(rated: Rated): HTMLTableRowElement {
  const line = make('tr', rated.yours ? 'yours' : '', '');
  const who = make('td', '', '');
  who.append(personLink(rated));
  line.append(make('td', '', `${String(rated.place)}°`), who, make('td', '', String(rated.rating)), make('td', '', String(rated.played)));
  return line;
}

async function load(): Promise<void> {
  const asked = game;
  const rows = await read('ranking', { game: asked }, rankingOf);
  if (asked !== game) return;
  for (const pick of element('picks', HTMLElement).querySelectorAll('button')) pick.ariaPressed = String(pick.value === game);
  show('ranked', rows.length > 0);
  show('empty', rows.length === 0);
  const body = element('ranked', HTMLTableElement).tBodies[0];
  if (body === undefined) throw new Error('the ranking has no body');
  body.replaceChildren(...rows.map(row));
}

element('picks', HTMLElement).replaceChildren(...GAMES.map(known => {
  const pick = make('button', '', TITLES[known].toLowerCase());
  pick.type = 'button';
  pick.value = known;
  pick.addEventListener('click', () => {
    game = known;
    history.replaceState(null, '', `#${known}`);
    attempt(pick, load);
  });
  return pick;
}));
openSocial(load);
