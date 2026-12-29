import { NAME_RULE, validName } from '../../game/naming.ts';
import type { Grant } from '../../protocol.ts';
import { TOO_WEAK, weak } from '../../password.ts';
import { OFFICIAL } from '../../social.ts';
import { signedIn, signIn } from '../account.ts';
import { element, show } from '../dom.ts';
import { leftFrom, savedGrant } from '../memory.ts';
import { awaitedFriend } from './awaited.ts';
import { broughtByGoogle, goToGoogle } from './google.ts';
import { openSocial } from './opening.ts';
import { onSubmit, say } from './parts.ts';
import { enterAs, registerWith } from './password.ts';

const name = element('called', HTMLInputElement);
const password = element('password', HTMLInputElement);
let coded = false;

function leave(): void {
  if (awaitedFriend() !== null) {
    location.replace(leftFrom() ?? '/');
    return;
  }
  const from = document.referrer === '' ? null : new URL(document.referrer);
  if (from?.origin === location.origin && from.pathname !== location.pathname && history.length > 1) history.back();
  else location.replace('/');
}

function done(grant: Grant): void {
  signedIn(grant);
  leave();
}

async function welcome(): Promise<void> {
  const credential = broughtByGoogle();
  if (credential === null) return;
  await signIn(credential);
  location.replace(leftFrom() ?? '/');
}

element('with-google', HTMLButtonElement).addEventListener('click', goToGoogle);
name.addEventListener('input', () => { name.setCustomValidity(''); });
onSubmit('access', async () => {
  const called = name.value.trim();
  name.setCustomValidity(validName(called) || called === OFFICIAL ? '' : NAME_RULE);
  if (!name.reportValidity()) return;
  if (element('fresh', HTMLInputElement).checked && weak(password.value, called)) {
    say(TOO_WEAK);
    return;
  }
  if (!element('fresh', HTMLInputElement).checked) {
    done(await enterAs(called, password.value));
    return;
  }
  const { grant, code } = await registerWith(called, password.value);
  coded = true;
  signedIn(grant);
  show('entering', false);
  element('recovery-code', HTMLElement).textContent = code;
  show('recovery', true);
});
for (const id of ['known', 'fresh']) element(id, HTMLInputElement).addEventListener('change', () => {
  const fresh = element('fresh', HTMLInputElement).checked;
  password.autocomplete = fresh ? 'new-password' : 'current-password';
  element('go', HTMLButtonElement).textContent = fresh ? 'crea l’account' : 'entra';
  show('forgotten', !fresh);
  show('promise', fresh);
  say('');
});

element('kept', HTMLButtonElement).addEventListener('click', leave);
openSocial(() => { show('entering', savedGrant() === null && !coded); });
welcome().catch((error: unknown) => {
  console.error(error);
  say('accesso non riuscito, riprova');
});
