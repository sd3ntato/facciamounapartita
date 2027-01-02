import { type Language, languageOf, preferred } from '../languages.ts';

const KEY = 'language';
const OFFERS: Readonly<Record<Language, string>> = { it: 'gioca in italiano', en: 'play in English', fr: 'jouer en français' };

export function savedLanguage(): Language | null {
  return languageOf(localStorage.getItem(KEY) ?? '');
}

export function saveLanguage(language: Language | null): void {
  if (language === null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, language);
}

function pageIn(language: Language | null): string | null {
  if (language === null || language === languageOf(document.documentElement.lang)) return null;
  const twin = document.querySelector<HTMLLinkElement>(`link[rel=alternate][hreflang="${language}"]`);
  return twin === null ? null : new URL(twin.href).pathname + location.search + location.hash;
}

function offer(language: Language, address: string): void {
  const home = document.querySelector('#home:not(:has(#goals)), main.page');
  if (home === null) return;
  const link = document.createElement('a');
  link.id = 'offered';
  link.className = 'small';
  link.href = address;
  link.lang = language;
  link.hreflang = language;
  link.textContent = OFFERS[language];
  home.prepend(link);
}

export function followLanguage(): void {
  const saved = savedLanguage();
  const known = pageIn(saved);
  if (known !== null) {
    location.replace(known);
    return;
  }
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[hreflang]') : null;
    if (link !== null) saveLanguage(languageOf(link.hreflang));
  });
  const wanted = saved === null ? preferred(navigator.languages) : null;
  const address = pageIn(wanted);
  if (wanted !== null && address !== null) document.addEventListener('DOMContentLoaded', () => { offer(wanted, address); });
}
