const FOUND_KEY = 'scala40-found';

export function markFound(): void {
  sessionStorage.setItem(FOUND_KEY, document.title);
}

export function announceFound(): void {
  const title = sessionStorage.getItem(FOUND_KEY);
  sessionStorage.removeItem(FOUND_KEY);
  if (title === null || !document.hidden) return;
  document.title = `partita trovata! · ${title}`;
  document.addEventListener('visibilitychange', () => { document.title = title; }, { once: true });
}
