export type Play =
  | { readonly type: 'pull'; readonly at: number }
  | { readonly type: 'nudge'; readonly card: number };
