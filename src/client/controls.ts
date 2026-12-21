import { send } from './channel.ts';
import { element } from './dom.ts';
import { newTable, openTable, tableLink } from './link.ts';
import { lastTable, saveName, savedGrant } from './memory.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

async function copyLink(): Promise<void> {
  await navigator.clipboard.writeText(tableLink());
  store.notice = { text: 'link copiato, mandalo agli amici', lasting: false };
  changed();
}

export function wire(): void {
  click('create', newTable);
  element('title', HTMLHeadingElement).addEventListener('click', () => { element('glyph', HTMLImageElement).classList.toggle('shown'); });
  click('return', () => {
    const code = lastTable();
    if (code === null) throw new Error('there is no table to return to');
    openTable(code);
  });
  click('copy', () => { void copyLink(); });
  click('bot', () => { send({ type: 'bot' }); });
  click('start', () => { send({ type: 'start' }); });
  click('stock', () => { send({ type: 'draw' }); });
  click('pile', () => { send({ type: 'take' }); });
  click('leave', () => { location.assign(location.pathname); });
  click('order', () => {
    store.order = store.order === 'suit' ? 'rank' : 'suit';
    changed();
  });
  click('next', () => { send({ type: 'next' }); });
  element('sit', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = element('name', HTMLInputElement).value.trim();
    saveName(name);
    send({ type: 'join', name, session: savedGrant()?.session ?? null });
  });
}
