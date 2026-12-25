import { FEEDBACK, type Feedback, type Topic } from '../feedback.ts';
import { deviceKind } from './device.ts';
import { element } from './dom.ts';

function say(text: string): void {
  element('thanks', HTMLParagraphElement).textContent = text;
}

async function sendFeedback(game: Topic, text: string): Promise<void> {
  const feedback: Feedback = { game, device: deviceKind(), text };
  const response = await fetch(FEEDBACK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feedback) });
  if (!response.ok) throw new Error(`the feedback was refused: ${String(response.status)}`);
}

export function wireFeedback(topic: Topic): void {
  const written = element('opinion', HTMLTextAreaElement);
  const button = element('tell', HTMLButtonElement);
  written.addEventListener('input', () => { say(''); });
  element('feedback', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const text = written.value.trim();
    if (text === '') return;
    button.disabled = true;
    sendFeedback(topic, text).then(() => {
      written.value = '';
      say('ricevuto, grazie!');
    }).catch((error: unknown) => {
      console.error(error);
      say('non è partito, riprova tra poco');
    }).finally(() => { button.disabled = false; });
  });
}
