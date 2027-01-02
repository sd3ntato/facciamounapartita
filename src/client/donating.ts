import { type Tester, TESTERS } from '../testers.ts';
import { element, show } from './dom.ts';

async function send(tester: Tester): Promise<void> {
  const response = await fetch(TESTERS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tester) });
  if (!response.ok) throw new Error(`the tester was refused: ${String(response.status)}`);
}

const form = element('tester', HTMLFormElement);
const email = element('email', HTMLInputElement);
const button = element('enlist', HTMLButtonElement);

element('join', HTMLButtonElement).addEventListener('click', () => {
  form.hidden = false;
  email.focus();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  button.disabled = true;
  show('unsent', false);
  send({ email: email.value.trim() }).then(() => {
    form.hidden = true;
    show('joined', true);
  }).catch((error: unknown) => {
    console.error(error);
    show('unsent', true);
  }).finally(() => { button.disabled = false; });
});
