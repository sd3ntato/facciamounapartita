export const RAISES = [1, 5, 10] as const;
export type Raise = (typeof RAISES)[number];

export type Play =
  | { readonly type: 'pass' }
  | { readonly type: 'stay' }
  | { readonly type: 'raise'; readonly by: Raise }
  | { readonly type: 'open'; readonly card: number };
