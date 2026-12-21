import { GOOGLE_CLIENT_ID } from '../google.ts';
import { myStats, signIn, signOut } from './account.ts';
import { element, show } from './dom.ts';
import { savedGrant } from './memory.ts';

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';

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

function loadGoogle(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT;
    script.addEventListener('load', () => { resolve(); });
    script.addEventListener('error', () => { reject(new Error('Google sign-in could not be loaded')); });
    document.head.append(script);
  });
}

async function offerGoogle(): Promise<void> {
  await loadGoogle();
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: response => { signIn(response.credential).then(render).catch(failed); }, auto_select: false });
  google.accounts.id.renderButton(element('gsi', HTMLSpanElement), { theme: 'outline', size: 'small', text: 'signin_with', shape: 'pill' });
  loaded = true;
  await render();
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
