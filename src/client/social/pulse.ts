import { TITLES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { type Me, POLLING, slugOf } from '../../social.ts';
import { make } from '../dom.ts';
import { tableCode } from '../link.ts';
import { savedGrant } from '../memory.ts';
import { callBack } from '../title.ts';
import { write } from './asking.ts';
import { me, refreshMe, watchMe } from './me.ts';
import { nothing } from './shapes.ts';

interface Call {
  readonly game: GameName;
  readonly code: string;
  readonly text: string;
  readonly refuse: () => Promise<unknown>;
}

const refused = new Set<string>();

function callsOf({ matches, invites }: Me): Call[] {
  return [
    ...matches.map(({ game, code, title, against }): Call => ({ game, code, text: `${title}: tocca a te contro ${against}`, refuse: () => Promise.resolve() })),
    ...invites.map(({ game, code, host }): Call => ({ game, code, text: `${host.name} ti invita a ${TITLES[game].toLowerCase()}`, refuse: () => write('answered', { slug: slugOf(host.name) }, nothing) })),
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
  const away = (): void => {
    refused.add(call.code);
    call.refuse().catch(failed);
    render(me());
  };
  box.append(make('p', '', call.text), pressed('gioca', 'accetta un invito', () => {
    away();
    location.assign(`/${call.game}#${call.code}`);
  }), pressed('non ora', 'rifiuta un invito', away));
  document.body.append(box);
  callBack(call.text);
}

function beat(): void {
  if (savedGrant() !== null) refreshMe().catch(failed);
}

function mark(id: string, name: string, waiting: number): void {
  const link = document.getElementById(id);
  if (link !== null) link.textContent = waiting === 0 ? name : `${name} (${String(waiting)})`;
}

function count(known: Me | null): void {
  mark('to-friends', 'amici', known?.asking.length ?? 0);
  mark('to-wall-page', 'bacheca', known?.answers ?? 0);
}

export function startPulse(): void {
  watchMe(count);
  watchMe(render);
  setInterval(beat, POLLING);
  document.addEventListener('visibilitychange', beat);
}
