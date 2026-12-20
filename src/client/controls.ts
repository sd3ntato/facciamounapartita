import { send } from './channel.ts';
import { element } from './dom.ts';
import { lay, stage, throwAway } from './intents.ts';
import { newTable, tableLink } from './link.ts';
import { saveName } from './memory.ts';
import { changed, store } from './store.ts';

function click(id: string, action: () => void): void {
  element(id, HTMLButtonElement).addEventListener('click', action);
}

async function share(): Promise<void> {
  const url = tableLink();
  const optional: Partial<Pick<Navigator, 'share'>> = navigator;
  if (optional.share !== undefined) {
    await navigator.share({ title: 'Scala 40', url }).catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
    });
    return;
  }
  await navigator.clipboard.writeText(url);
  store.notice = 'link copiato, mandalo agli amici';
  changed();
}

export function wire(): void {
  click('create', newTable);
  click('share', () => { void share(); });
  click('start', () => { send({ type: 'start' }); });
  click('stock', () => { send({ type: 'draw' }); });
  click('pile', () => { send({ type: 'take' }); });
  click('group', stage);
  click('lay', lay);
  click('throw', throwAway);
  click('undo', () => { send({ type: 'undo' }); });
  click('order', () => {
    store.order = store.order === 'suit' ? 'rank' : 'suit';
    changed();
  });
  click('next', () => {
    if (store.view?.table?.phase === 'over') newTable();
    else send({ type: 'next' });
  });
  element('sit', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = element('name', HTMLInputElement).value.trim();
    saveName(name);
    send({ type: 'join', name, token: null });
  });
}
