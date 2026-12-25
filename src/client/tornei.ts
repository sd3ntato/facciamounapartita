import { element } from './dom.ts';
import { wireFeedback } from './opinions.ts';
import { wireVisits } from './visits.ts';

const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const picks = [...document.querySelectorAll<HTMLButtonElement>('[data-pick]')];

function given(found: HTMLElement, name: 'pick' | 'play' | 'games' | 'until'): string {
  const value = found.dataset[name];
  if (value === undefined) throw new Error(`a part of the page has no ${name}`);
  return value;
}

function list(picked: string): void {
  for (const pick of picks) pick.setAttribute('aria-pressed', String(given(pick, 'pick') === picked));
  for (const play of document.querySelectorAll<HTMLElement>('[data-play]')) play.hidden = given(play, 'play') !== picked;
  let any = false;
  for (const region of document.querySelectorAll<HTMLElement>('.region')) {
    const rows = [...region.querySelectorAll('li')];
    for (const row of rows) row.hidden = given(row, 'until') < today || (picked !== '' && !given(row, 'games').split(' ').includes(picked));
    region.hidden = rows.every(({ hidden }) => hidden);
    const link = document.querySelector<HTMLAnchorElement>(`#regions a[href="#${region.id}"]`);
    if (link === null) throw new Error(`there is no link to ${region.id}`);
    link.hidden = region.hidden;
    any ||= !region.hidden;
  }
  element('none', HTMLParagraphElement).hidden = any;
}

for (const pick of picks) pick.addEventListener('click', () => { list(given(pick, 'pick')); });
list('');
wireFeedback('tornei');
wireVisits();
