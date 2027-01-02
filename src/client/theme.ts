import type { Theme } from '../visiting.ts';
import { savedTaste } from './tastes.ts';

const GROUNDS: Readonly<Record<Theme, string>> = { light: '#fafafa', dark: '#212121' };
export const DARK = matchMedia('(prefers-color-scheme: dark)');

export function savedTheme(): Theme | null {
  const saved = savedTaste('theme');
  return saved === 'light' || saved === 'dark' ? saved : null;
}

export function shownTheme(): Theme {
  return savedTheme() ?? (DARK.matches ? 'dark' : 'light');
}

function groundMeta(): HTMLMetaElement {
  const known = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
  if (known !== null) return known;
  const made = document.createElement('meta');
  made.name = 'theme-color';
  document.head.append(made);
  return made;
}

export function applyTheme(): void {
  const theme = shownTheme();
  document.documentElement.dataset.theme = theme;
  groundMeta().content = GROUNDS[theme];
}
