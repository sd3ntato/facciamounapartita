import { ofGame, TITLES } from '../../game/kin.ts';
import { slugOf } from '../../social.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { tableCode } from '../link.ts';
import { page } from '../page.ts';
import { store } from '../store.ts';
import { reason, write } from './asking.ts';
import { publish } from './drafts.ts';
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

function calling(code: string): HTMLButtonElement[] {
  if ((me()?.profile ?? null) === null || invited.has(code)) return [];
  const game = page().game;
  return [offer('cerca compagni in bacheca', 'scritto in bacheca', 'cerca compagni in bacheca', async () => {
    await publish({ text: `C’è posto al mio tavolo ${ofGame(TITLES[game].toLowerCase())}: chi viene?`, game, cup: null, code });
    invited.add(code);
  })];
}

function waitingFor(view: AnyView): HTMLButtonElement[] {
  const code = tableCode();
  if (view.table !== null || view.cup !== null || view.you === null || view.seats.length >= view.size || code === null) return [];
  const free = (me()?.friends ?? []).filter(({ name, presence }) => presence === 'online' && !invited.has(`${code} ${name}`) && view.seats.every(({ profile }) => profile !== name));
  return [...free.map(({ name }) => offer(`invita ${name}`, `${name}: invito mandato`, 'invita un amico', async () => {
    await write('invite', { slug: slugOf(name), game: page().game, code }, nothing);
    invited.add(`${code} ${name}`);
  })), ...calling(code)];
}

function unknown(name: string): boolean {
  const known = me();
  if ((known?.profile ?? null) === null || known?.profile?.name === name) return false;
  return ![known?.friends, known?.asked, known?.blocked].some(people => people?.some(person => person.name === name));
}

function metAt(view: AnyView): HTMLElement[] {
  if (view.table === null || view.you === null || !page().look(view.table).over) return [];
  const met = view.seats.flatMap(({ profile }) => (profile !== null && unknown(profile) ? [profile] : []));
  if (me()?.profile === null && view.seats.some(({ bot, covered }, seat) => !bot && !covered && seat !== view.you)) {
    const naming = make('a', 'small', 'scegli un nome: entri in classifica e trovi gli amici');
    naming.href = '/impostazioni';
    return [naming];
  }
  return met.map(name => offer(`aggiungi ${name} agli amici`, 'richiesta mandata', 'aggiungi agli amici', () => write('friend', { slug: slugOf(name), wanted: true }, nothing)));
}

export function renderCompany(): void {
  const { view } = store;
  if (view === null) return;
  const { cup } = view;
  show('in-cup', cup !== null);
  if (cup?.closed === true) {
    location.replace(`/torneo/${cup.id}`);
    return;
  }
  if (cup !== null) {
    const link = element('in-cup', HTMLAnchorElement);
    link.textContent = cup.title;
    link.href = `/torneo/${cup.id}`;
  }
  fill('inviting', waitingFor(view));
  fill('met', metAt(view));
}
