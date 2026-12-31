export const LANGUAGES = ['it', 'en', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];

export function languageOf(tag: string): Language | null {
  const [base] = tag.toLowerCase().split('-');
  return LANGUAGES.find(language => language === base) ?? null;
}

export function preferred(tags: readonly string[]): Language | null {
  return tags.map(languageOf).find(language => language !== null) ?? null;
}
