export interface Guest {
  readonly name: string;
  readonly token: string;
}

export interface Room<G> {
  readonly guests: readonly Guest[];
  readonly game: G;
}

export type Order<A> =
  | { readonly type: 'join'; readonly name: string }
  | { readonly type: 'resume'; readonly token: string | null }
  | { readonly type: 'leave' }
  | { readonly type: 'dismiss'; readonly name: string }
  | { readonly type: 'act'; readonly act: A }
  | { readonly type: 'live'; readonly live: string };

export interface Here {
  readonly guests: readonly Guest[];
  readonly online: ReadonlySet<number>;
}

export interface Rules<G, A, S> {
  readonly most: number;
  readonly begin: () => G;
  readonly seated: (game: G) => G;
  readonly left: (game: G, seat: number) => G;
  readonly act: (game: G, seat: number, act: A, here: Here) => G;
  readonly leads: (game: G, seat: number) => boolean;
  readonly parse: (body: Record<string, unknown>) => A;
  readonly show: (game: G, seat: number | null) => S;
}

export interface Shown {
  readonly name: string;
  readonly online: boolean;
}

export interface PartyView<S> {
  readonly guests: readonly Shown[];
  readonly you: number | null;
  readonly state: S;
}

export type PartyMessage<S> =
  | { readonly type: 'version'; readonly id: string }
  | { readonly type: 'seat'; readonly token: string | null }
  | { readonly type: 'view'; readonly view: PartyView<S> }
  | { readonly type: 'live'; readonly seat: number; readonly live: string }
  | { readonly type: 'error'; readonly message: string };

export const PARTIES = ['fiches'] as const;
export type PartyName = (typeof PARTIES)[number];

export const LIVE = /^[\w+/=:,.-]{1,2000}$/;

export function partyPath(party: PartyName, code: string): string {
  return `/api/party/${party}/${code}`;
}
