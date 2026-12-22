export interface Play {
  readonly type: 'lay';
  readonly card: number;
  readonly take: readonly number[];
}
