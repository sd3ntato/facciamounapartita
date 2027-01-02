import { atGame, TITLES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { type Me, POLLING, slugOf } from '../../social.ts';
import { element, make } from '../dom.ts';
import { tableCode } from '../link.ts';
import { savedGrant } from '../memory.ts';
import { callBack } from '../title.ts';
import { write } from './asking.ts';
import { me, refreshMe, watchMe } from './me.ts';
import { nothing } from './shapes.ts';
import { wireTastes } from './tastes.ts';

interface Call {
  readonly game: GameName;
  readonly code: string;
  readonly text: string;
  readonly answer: (coming: boolean) => Promise<unknown>;
}

const MINUTE = 60_000;
const FORGOTTEN = 60 * MINUTE;
const refused = new Set<string>();

function callsOf({ matches, invites }: Me): Call[] {
  return [
    ...matches.map(({ game, code, title, against }): Call => ({ game, code, text: `${title}: tocca a te contro ${against}`, answer: () => Promise.resolve() })),
    ...invites.map(({ game, code, host }): Call => ({ game, code, text: `${host.name} ti invita ${atGame(TITLES[game].toLowerCase())}`, answer: coming => write('answered', { slug: slugOf(host.name), coming }, nothing) })),
  ].filter(({ code }) => code !== tableCode() && !refused.has(code));
}

function failed(error: unknown): void {
  console.error(error);
}

function pressed(text: string, label: string, act: () => void): HTMLButtonElement {
  const button = make('button', '', text);
  button.type = 'button';
  button.dataset.label = label;
  button.addEventListener('click', act);
  return button;
}

function render(known: Me | null): void {
  const [call] = known === null ? [] : callsOf(known);
  const shown = document.getElementById('calling');
  if (call === undefined) {
    shown?.remove();
    return;
  }
  if (shown?.dataset.code === call.code) return;
  shown?.remove();
  const box = make('section', '', '');
  box.id = 'calling';
  box.dataset.code = call.code;
  box.setAttribute('role', 'status');
  const away = (coming: boolean): void => {
    refused.add(call.code);
    call.answer(coming).catch(failed);
    render(me());
  };
  box.append(make('p', '', call.text), pressed('gioca', 'accetta un invito', () => {
    away(true);
    location.assign(`/${call.game}#${call.code}`);
  }), pressed('non ora', 'rifiuta un invito', () => { away(false); }));
  document.body.append(box);
  callBack(call.text);
}

let asked = 0;
let seen = Date.now();

function beat(): void {
  if (savedGrant() === null) return;
  asked = Date.now();
  refreshMe().catch(failed);
}

function beatSlowlyWhenHidden(): void {
  const now = Date.now();
  if (!document.hidden) seen = now;
  const wait = document.hidden ? now - seen < FORGOTTEN ? MINUTE : 4 * MINUTE : 0;
  if (now - asked >= wait) beat();
}

function count(known: Me | null): void {
  const bell = element('bell', HTMLAnchorElement);
  const unread = known?.unread ?? 0;
  bell.hidden = (known?.profile ?? null) === null;
  bell.classList.toggle('ringing', unread > 0);
  bell.ariaLabel = unread === 0 ? 'notifiche' : `notifiche, ${String(unread)} da leggere`;
  element('unread', HTMLSpanElement).textContent = unread === 0 ? '' : String(unread);
}

export function startPulse(): void {
  wireTastes();
  watchMe(count);
  watchMe(render);
  setInterval(beatSlowlyWhenHidden, POLLING);
  document.addEventListener('visibilitychange', beat);
}
