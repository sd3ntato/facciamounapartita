export const PHRASES = ['ciao!', 'bella mano', 'che fortuna', 'ci sei?', 'un’altra?', 'devo andare, grazie!', '😄', '😅', '👏', '😢'] as const;
export const LONGEST_TEXT = 80;
export const TEXT_RULE = 'scrivi fino a 80 caratteri, senza link';

const LINK = /https?:|www\.|[\w-]+\.(?:(?:com|it|net|org|gg|ru|xyz|info|app|link|ly|eu|shop|online|site|store|club|live)\b|[a-z]{2,}\/)/iu;
const PLAIN = /^[^\p{C}\p{Zl}\p{Zp}]+$/u;

export type Talk =
  | { readonly kind: 'phrase'; readonly phrase: number }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'open'; readonly asking: boolean }
  | { readonly kind: 'close' }
  | { readonly kind: 'back' };

export function validText(text: string): boolean {
  return text.length <= LONGEST_TEXT && text.trim() === text && PLAIN.test(text.replaceAll('\u200d', '')) && !LINK.test(text.normalize('NFKC').replaceAll('。', '.'));
}
