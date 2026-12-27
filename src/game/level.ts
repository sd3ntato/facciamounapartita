export const LEVELS = ['easy', 'medium'] as const;
export type Level = (typeof LEVELS)[number];
