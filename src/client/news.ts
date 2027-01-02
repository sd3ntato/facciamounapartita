export const YOURS = 'yours';
export const QUIET = 'quiet';

export interface Told {
  readonly text: string;
  readonly scene: string;
}

function wordsOf({ text }: Told): string {
  return text.replaceAll(/[\d½]+/g, '');
}

export function isNews(before: Told | null, now: Told): boolean {
  if (before === null || now.scene === QUIET || wordsOf(before) === wordsOf(now)) return false;
  return now.scene === YOURS || now.scene !== before.scene;
}
