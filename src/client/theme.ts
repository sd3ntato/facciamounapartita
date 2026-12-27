import type { Theme } from '../visiting.ts';

const THEME_KEY = 'scala40-theme';
const GROUNDS: Readonly<Record<Theme, string>> = { light: '#fafafa', dark: '#212121' };
export const DARK = matchMedia('(prefers-color-scheme: dark)');

export function savedTheme(): Theme | null {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : null;
}

export function shownTheme(): Theme {
  return savedTheme() ?? (DARK.matches ? 'dark' : 'light');
}

export function applyTheme(): void {
  const theme = shownTheme();
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', GROUNDS[theme]);
}

export function saveTheme(theme: Theme | null): void {
  if (theme === null) localStorage.removeItem(THEME_KEY);
  else localStorage.setItem(THEME_KEY, theme);
  applyTheme();
}
