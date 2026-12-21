import { GOOGLE_CLIENT_ID } from '../google.ts';
import { myStats, signIn, signOut } from './account.ts';
import { element, show } from './dom.ts';
import { drawn, loadGoogle } from './gsi.ts';
import { savedGrant } from './memory.ts';

let loaded = false;

function counted(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

async function render(): Promise<void> {
  const grant = savedGrant();
  show('signin', grant === null && !loaded);
  show('gsi', grant === null && loaded);
  show('signout', grant !== null);
  element('who', HTMLSpanElement).textContent = '';
  if (grant === null) return;
  const stats = await myStats();
  if (stats === null) return render();
  const name = element('name', HTMLInputElement);
  if (name.value === '' && grant.name !== null) name.value = grant.name;
  element('who', HTMLSpanElement).textContent = `${grant.name ?? 'il tuo account'} · ${counted(stats.played, 'partita', 'partite')} · ${counted(stats.won, 'vinta', 'vinte')} · ${counted(stats.closed, 'chiusura', 'chiusure')}`;
}

function failed(error: unknown): void {
  console.error(error);
  element('who', HTMLSpanElement).textContent = 'accesso non riuscito, riprova';
}

async function offerGoogle(): Promise<void> {
  const signin = element('signin', HTMLButtonElement);
  const holder = element('gsi', HTMLSpanElement);
  signin.disabled = true;
  holder.classList.add('pending');
  show('gsi', true);
  try {
    await loadGoogle();
    google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: response => { signIn(response.credential).then(render).catch(failed); }, auto_select: false });
    const ready = drawn(holder);
    google.accounts.id.renderButton(holder, { theme: 'outline', size: 'small', text: 'signin_with', shape: 'pill' });
    await ready;
    loaded = true;
  } finally {
    signin.disabled = false;
    holder.classList.remove('pending');
    await render();
  }
}

export function wireAccount(): void {
  element('signin', HTMLButtonElement).addEventListener('click', () => { offerGoogle().catch(failed); });
  element('signout', HTMLButtonElement).addEventListener('click', () => {
    signOut();
    if (loaded) google.accounts.id.disableAutoSelect();
    render().catch(failed);
  });
  render().catch(failed);
}
