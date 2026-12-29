import type { Grant } from '../protocol.ts';
import { renewSession, signOut } from './account.ts';
import { element, show } from './dom.ts';
import { savedGrant, saveLeft, stillSaved } from './memory.ts';
import { tableCode } from './link.ts';
import { awaitedFriend, forgetFriend } from './social/awaited.ts';
import { refreshMe } from './social/me.ts';

const SIGNING = ['/accedi', '/profilo'];

type Greeting = (grant: Grant) => Promise<string | null>;

let greeting: Greeting | null = null;

async function render(): Promise<void> {
  const grant = savedGrant();
  show('signin', grant === null);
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

export function refreshAccount(): void {
  render().catch(failed);
}

export function wireAccount(greet: Greeting): void {
  greeting = greet;
  if (!SIGNING.includes(location.pathname) && awaitedFriend()?.code !== tableCode()) forgetFriend();
  renewSession().catch((error: unknown) => { console.error(error); });
  element('signin', HTMLAnchorElement).addEventListener('click', ({ currentTarget }) => {
    if (currentTarget instanceof HTMLAnchorElement && currentTarget.pathname !== location.pathname) saveLeft(`${location.pathname}${location.hash}`);
  });
  element('signout', HTMLButtonElement).addEventListener('click', () => {
    signOut();
    refreshAccount();
  });
  addEventListener('pageshow', ({ persisted }) => { if (persisted) refreshAccount(); });
  refreshAccount();
}
