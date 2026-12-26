import { GOOGLE_CLIENT_ID } from '../google.ts';
import type { Grant } from '../protocol.ts';
import { signIn, signOut } from './account.ts';
import { element, show } from './dom.ts';
import { drawn, loadGoogle } from './gsi.ts';
import { savedGrant, stillSaved } from './memory.ts';
import { refreshMe } from './social/me.ts';

type Greeting = (grant: Grant) => Promise<string | null>;

let loaded = false;
let greeting: Greeting | null = null;

async function render(): Promise<void> {
  const grant = savedGrant();
  show('signin', grant === null && !loaded);
  show('gsi', grant === null && loaded);
  show('signout', grant !== null);
  show('mine', grant !== null);
  element('who', HTMLSpanElement).textContent = '';
  await refreshMe().catch((error: unknown) => { console.error(error); });
  if (grant === null || greeting === null) return;
  if (!stillSaved(grant)) return render();
  const words = await greeting(grant);
  if (words === null) return render();
  if (stillSaved(grant)) element('who', HTMLSpanElement).textContent = words;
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

export function refreshAccount(): void {
  render().catch(failed);
}

export function wireAccount(greet: Greeting): void {
  greeting = greet;
  element('signin', HTMLButtonElement).addEventListener('click', () => { offerGoogle().catch(failed); });
  element('signout', HTMLButtonElement).addEventListener('click', () => {
    signOut();
    refreshAccount();
  });
  addEventListener('pageshow', ({ persisted }) => { if (persisted) refreshAccount(); });
  refreshAccount();
}
