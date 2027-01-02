import { NAME_RULE, validName } from '../../game/naming.ts';
import { TOO_WEAK, weak } from '../../password.ts';
import { AVATARS } from '../../social.ts';
import { renderDecks, wireWishes } from '../decking.ts';
import { FAMILIES } from '../decks.ts';
import { element, make } from '../dom.ts';
import { whenBack } from '../dressing.ts';
import { forgetGrant, leftFrom, saveGrant } from '../memory.ts';
import { reason, write } from './asking.ts';
import { awaitedFriend } from './awaited.ts';
import { savedDraft } from './drafts.ts';
import { me, refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { certain, onSubmit, portrait, quiet, say } from './parts.ts';
import { newRecovery, proven, renew } from './password.ts';
import { nothing, profileOf } from './shapes.ts';
import { shareTastes } from './tastes.ts';
import { chooseTaste, savedTaste } from '../tastes.ts';
import { applyTheme } from '../theme.ts';

const PASSWORD_FIRST = 'prima scrivi qui sopra la password di adesso';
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
  const newcomer = filled === '';
  await write('profile', { name, avatar: chosen() }, profileOf);
  await refreshMe();
  if (savedDraft() !== null) location.assign('/bacheca');
  else if (newcomer && awaitedFriend() !== null) location.assign(leftFrom() ?? '/');
  say('salvato');
});

const CHOICES = [{ id: 'themes', taste: 'theme' }, { id: 'languages', taste: 'language' }] as const;

function renderChoices(): void {
  for (const { id, taste } of CHOICES) for (const radio of document.querySelectorAll<HTMLInputElement>(`#${id} input`)) radio.checked = radio.value === savedTaste(taste);
}

for (const { id, taste } of CHOICES) element(id, HTMLElement).addEventListener('change', ({ target }) => {
  if (!(target instanceof HTMLInputElement)) throw new Error('a choice is not a radio');
  chooseTaste(taste, target.value);
  applyTheme();
  shareTastes();
});

element('recover', HTMLButtonElement).addEventListener('click', () => {
  const { value } = element('current', HTMLInputElement);
  if (value === '') {
    say(PASSWORD_FIRST);
    return;
  }
  newRecovery(filled, value).then(code => { say(`il tuo nuovo codice di recupero: ${code}. Quello di prima non vale più`); }).catch((error: unknown) => { say(reason(error)); });
});
element('goodbye', HTMLElement).append(quiet(certain('esci da tutti i dispositivi', 'esci ovunque', async () => {
  await write('leave-all', {}, nothing);
  forgetGrant();
  location.assign('/');
})), make('br', '', ''), quiet(certain('elimina l’account e tutto quello che hai scritto', 'elimina l’account', async () => {
  const { value } = element('current', HTMLInputElement);
  if (me()?.locked === true && value === '') {
    say(PASSWORD_FIRST);
    return;
  }
  await write('delete', me()?.locked === true ? { proof: await proven(filled, value) } : {}, nothing);
  forgetGrant();
  location.assign('/');
})));

onSubmit('renewing', async () => {
  const [current, renewed] = [element('current', HTMLInputElement), element('renewed', HTMLInputElement)];
  if (weak(renewed.value, filled)) {
    say(TOO_WEAK);
    return;
  }
  saveGrant(await renew(filled, current.value, renewed.value));
  current.value = '';
  renewed.value = '';
  say('password cambiata: sugli altri dispositivi devi rientrare');
});

function renderTastes(): void {
  renderChoices();
  renderDecks(element('decks', HTMLElement), FAMILIES);
}

openSocial(known => {
  renderTastes();
  element('renewing', HTMLFormElement).hidden = known?.locked !== true;
  element('profile', HTMLFormElement).hidden = known === null;
  element('goodbye', HTMLElement).hidden = known === null;
  const profile = known?.profile ?? null;
  if (profile === null) {
    if (filled !== '') field.value = '';
    filled = '';
    return;
  }
  if (filled === profile.name) return;
  filled = profile.name;
  field.value = profile.name;
  for (const radio of document.querySelectorAll<HTMLInputElement>('#avatars input')) radio.checked = radio.value === profile.avatar;
});
wireWishes();
whenBack(renderTastes);
