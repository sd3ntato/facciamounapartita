import { tellPlayed } from './decking.ts';
import { callBack } from './title.ts';

const FOUND_KEY = 'scala40-found';

export function markFound(): void {
  sessionStorage.setItem(FOUND_KEY, 'yes');
}

export function announceFound(): void {
  const found = sessionStorage.getItem(FOUND_KEY);
  sessionStorage.removeItem(FOUND_KEY);
  if (found === null) return;
  callBack('partita trovata!');
  tellPlayed();
}
