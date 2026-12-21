import { GOOGLE_CLIENT_ID } from '../google.ts';
import { signIn, signOut, statsWith } from './account.ts';
import { element, show } from './dom.ts';
import { drawn, loadGoogle } from './gsi.ts';
import { savedGrant, stillSaved } from './memory.ts';
import { tallied } from './tallied.ts';

let loaded = false;

async function render(): Promise<void> {
  const grant = savedGrant();
  show('signin', grant === null && !loaded);
  show('gsi', grant === null && loaded);
  show('signout', grant !== null);
  element('who', HTMLSpanElement).textContent = '';
  if (grant === null) return;
  const stats = await statsWith(grant);
  if (stats === null) return render();
  if (!stillSaved(grant)) return;
  for (const id of ['name', 'player']) element(id, HTMLInputElement).value ||= grant.name ?? '';
  element('who', HTMLSpanElement).textContent = tallied(grant, stats);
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

export function wireAccount(): void {
  element('signin', HTMLButtonElement).addEventListener('click', () => { offerGoogle().catch(failed); });
  element('signout', HTMLButtonElement).addEventListener('click', () => {
    signOut();
    refreshAccount();
  });
  refreshAccount();
}
