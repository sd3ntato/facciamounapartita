import { slugOf } from '../../social.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { tableCode } from '../link.ts';
import { page } from '../page.ts';
import { store } from '../store.ts';
import { reason, write } from './asking.ts';
import { me } from './me.ts';
import { nothing } from './shapes.ts';

const invited = new Set<string>();

function offer(text: string, done: string, label: string, act: () => Promise<unknown>): HTMLButtonElement {
  const button = make('button', 'small', text);
  button.type = 'button';
  button.dataset.label = label;
  button.addEventListener('click', () => {
    button.disabled = true;
    act().then(() => { button.textContent = done; }).catch((error: unknown) => {
      button.disabled = false;
      button.textContent = reason(error);
    });
  });
  return button;
}

function fill(id: string, buttons: readonly HTMLElement[]): void {
  const holder = element(id, HTMLElement);
  const wanted = buttons.map(({ textContent }) => textContent).join('\n');
  show(id, buttons.length > 0);
  if (holder.dataset.shown === wanted) return;
  holder.dataset.shown = wanted;
  holder.replaceChildren(...buttons);
}

function waitingFor(view: AnyView): HTMLButtonElement[] {
  const code = tableCode();
  if (view.table !== null || view.you === null || view.seats.length >= view.size || code === null) return [];
  const free = (me()?.friends ?? []).filter(({ name, online }) => online && !invited.has(`${code} ${name}`) && view.seats.every(({ profile }) => profile !== name));
  return free.map(({ name }) => offer(`invita ${name}`, `${name}: invito mandato`, 'invita un amico', async () => {
    await write('invite', { slug: slugOf(name), game: page().game, code }, nothing);
    invited.add(`${code} ${name}`);
  }));
}

function unknown(name: string): boolean {
  const known = me();
  if ((known?.profile ?? null) === null || known?.profile?.name === name) return false;
  return ![known?.friends, known?.asked, known?.blocked].some(people => people?.some(person => person.name === name));
}

function metAt(view: AnyView): HTMLElement[] {
  if (view.table === null || view.you === null || !page().look(view.table).over) return [];
  const met = view.seats.flatMap(({ profile }) => (profile !== null && unknown(profile) ? [profile] : []));
  const back = make('a', '', 'torna al torneo');
  back.href = `/torneo/${view.cup ?? ''}`;
  return [...view.cup === null ? [] : [back], ...met.map(name => offer(`aggiungi ${name} agli amici`, 'richiesta mandata', 'aggiungi agli amici', () => write('friend', { slug: slugOf(name), wanted: true }, nothing)))];
}

export function renderCompany(): void {
  const { view } = store;
  if (view === null) return;
  fill('inviting', waitingFor(view));
  fill('met', metAt(view));
}
