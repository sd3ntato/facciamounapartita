import { NAME_RULE, validName } from '../../game/naming.ts';
import { AVATARS } from '../../social.ts';
import { element, make } from '../dom.ts';
import { forgetGrant } from '../memory.ts';
import { write } from './asking.ts';
import { savedDraft } from './drafts.ts';
import { refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { certain, onSubmit, playerPath, portrait, quiet, say } from './parts.ts';
import { renew } from './password.ts';
import { nothing, profileOf } from './shapes.ts';

let filled = '';

function choice(avatar: string, index: number): HTMLLabelElement {
  const label = make('label', '', '');
  const radio = make('input', '', '');
  radio.type = 'radio';
  radio.name = 'avatar';
  radio.value = avatar;
  radio.checked = index === 0;
  radio.ariaLabel = `carta ${String(index + 1)}`;
  label.append(radio, portrait(avatar));
  return label;
}

function chosen(): string {
  const radio = document.querySelector<HTMLInputElement>('#avatars input:checked');
  if (radio === null) throw new Error('no card is chosen');
  return radio.value;
}

element('avatars', HTMLElement).replaceChildren(...AVATARS.map(choice));
const field = element('called', HTMLInputElement);
field.addEventListener('input', () => { field.setCustomValidity(''); });
onSubmit('profile', async () => {
  const name = field.value.trim();
  field.setCustomValidity(validName(name) ? '' : NAME_RULE);
  if (!field.reportValidity()) return;
  await write('profile', { name, avatar: chosen() }, profileOf);
  await refreshMe();
  if (savedDraft() !== null) location.assign('/bacheca');
  say('salvato');
});
element('goodbye', HTMLElement).append(quiet(certain('elimina l’account e tutto quello che hai scritto', 'elimina l’account', async () => {
  await write('delete', {}, nothing);
  forgetGrant();
  location.assign('/');
})));

onSubmit('renewing', async () => {
  const [current, renewed] = [element('current', HTMLInputElement), element('renewed', HTMLInputElement)];
  await renew(filled, current.value, renewed.value);
  current.value = '';
  renewed.value = '';
  say('password cambiata');
});

openSocial(known => {
  element('renewing', HTMLFormElement).hidden = known?.locked !== true;
  element('profile', HTMLFormElement).hidden = known === null;
  element('goodbye', HTMLElement).hidden = known === null;
  const profile = known?.profile ?? null;
  if (profile === null) {
    if (filled !== '') field.value = '';
    filled = '';
    return;
  }
  element('public', HTMLAnchorElement).href = playerPath(profile.name);
  if (filled === profile.name) return;
  filled = profile.name;
  field.value = profile.name;
  for (const radio of document.querySelectorAll<HTMLInputElement>('#avatars input')) radio.checked = radio.value === profile.avatar;
});
