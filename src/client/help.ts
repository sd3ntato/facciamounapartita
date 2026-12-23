import { FEEDBACK, type Feedback } from '../feedback.ts';
import { deviceKind } from './device.ts';
import { element } from './dom.ts';
import { page } from './page.ts';
import { foldable } from './panel.ts';

function say(text: string): void {
  element('thanks', HTMLParagraphElement).textContent = text;
}

async function sendFeedback(text: string): Promise<void> {
  const feedback: Feedback = { game: page().game, device: deviceKind(), text };
  const response = await fetch(FEEDBACK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feedback) });
  if (!response.ok) throw new Error(`the feedback was refused: ${String(response.status)}`);
}

export function wireHelp(): void {
  foldable('help', 'guide');
  const written = element('opinion', HTMLTextAreaElement);
  const button = element('tell', HTMLButtonElement);
  written.addEventListener('input', () => { say(''); });
  element('feedback', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const text = written.value.trim();
    if (text === '') return;
    button.disabled = true;
    sendFeedback(text).then(() => {
      written.value = '';
      say('ricevuto, grazie!');
    }).catch((error: unknown) => {
      console.error(error);
      say('non è partito, riprova tra poco');
    }).finally(() => { button.disabled = false; });
  });
}
