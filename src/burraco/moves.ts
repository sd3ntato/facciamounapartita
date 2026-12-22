export type Play =
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | { readonly type: 'lay'; readonly cards: readonly number[] }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'discard'; readonly card: number };
