export type Play =
  | { readonly type: 'lay'; readonly card: number; readonly take: readonly number[] }
  | { readonly type: 'steal'; readonly card: number; readonly from: number };
