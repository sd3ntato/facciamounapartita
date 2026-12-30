export const MOST = 4;

export type Play = { readonly type: 'claim'; readonly cards: readonly number[] } | { readonly type: 'doubt'; readonly rank: number };
