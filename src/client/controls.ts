import { send } from './channel.ts';
import { element } from './dom.ts';
import { openTable, tableLink } from './link.ts';
import { lastTable, savedGrant } from './memory.ts';
import { chosenName } from './naming.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

async function copyLink(): Promise<void> {
  const link = tableLink();
  store.notice = await navigator.clipboard.writeText(link).then(
    () => ({ text: 'link copiato, mandalo agli amici', lasting: false }),
    (error: unknown) => {
      console.error(error);
      return { text: `copia tu il link: ${link}`, lasting: true };
    },
  );
  changed();
}

export function wire(): void {
  element('title', HTMLHeadingElement).addEventListener('click', () => { element('glyph', HTMLImageElement).classList.toggle('shown'); });
  click('return', () => {
    const code = lastTable();
    if (code === null) throw new Error('there is no table to return to');
    openTable(code);
  });
  click('copy', () => { void copyLink(); });
  click('bot', () => { send({ type: 'bot' }); });
  click('start', () => { send({ type: 'start' }); });
  click('leave', () => { location.assign(location.pathname); });
  click('order', () => {
    store.order = store.order === 'suit' ? 'rank' : 'suit';
    store.arranged = null;
    changed();
  });
  click('next', () => { send({ type: 'next' }); });
  element('sit', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = chosenName('name');
    if (name !== null) send({ type: 'join', name, session: savedGrant()?.session ?? null });
  });
}
