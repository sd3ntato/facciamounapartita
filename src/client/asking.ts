import { element, make, show } from './dom.ts';
import { renew } from './renewing.ts';

export interface Choice {
  readonly button: HTMLButtonElement;
  readonly choose: () => void;
}

let offered: readonly Choice[] = [];

export function choice(label: string, choose: () => void): Choice {
  return { button: make('button', '', label), choose };
}

export function wireAnswers(): void {
  element('answers', HTMLElement).addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-key]') : null;
    offered[Number(button?.dataset.key ?? -1)]?.choose();
  });
}

export function renderAnswers(question: string, choices: readonly Choice[]): void {
  show('asking', choices.length > 0);
  offered = choices;
  renew(element('answers', HTMLElement), choices.map(({ button }, at) => {
    button.type = 'button';
    button.dataset.key = String(at);
    return button;
  }));
  element('question', HTMLElement).textContent = question;
}
