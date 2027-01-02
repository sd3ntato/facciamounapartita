import { list, text } from './fields.ts';
import type { GameName } from './game/rules.ts';
import type { Tastes } from './tastes.ts';

export const SOCIAL = '/api/social/';
export const OFFICIAL = 'facciamounapartita.it';
export const LONGEST_POST = 280;
export const MOST_PICTURES = 4;
export const HEAVIEST_PICTURE = 500_000;
export const PICTURES = `${SOCIAL}pictures?id=`;
export const LONGEST_TITLE = 40;
export const HIDING_REPORTS = 3;
export const POSTS_PER_PAGE = 20;
export const RANKED = 50;
const TILE = /^[\w/-]{1,40}$/u;
const MOST_FAVOURITES = 80;
export const CUP_ID = /^[0-9a-f]{8}$/u;
export const ACCESS_NEEDED = 401;
export const PROFILE_NEEDED = 403;

const MINUTE = 60_000;
export const POLLING = 20_000;
export const ONLINE = 3 * MINUTE;
export const INVITE_LASTS = 10 * MINUTE;
export const CHECK_IN = 5 * MINUTE;
export const WALKOVER = 10 * MINUTE;
export const GONE = 5 * MINUTE;
export const CUP_SOON = 30 * MINUTE;
export const SHORTEST_TITLE = 3;
export const TABLE_WAITS = 30 * MINUTE;
export const DUELS_A_DAY = 5;

const FRENCH = ['S', 'H', 'D', 'C'].flatMap(suit => ['A', 'K', 'Q', 'J'].map(rank => `cards/${rank}${suit}`));
const NEAPOLITAN = ['D', 'C', 'S', 'B'].flatMap(suit => ['1', '10', '9', '8'].map(rank => `napoletane/${suit}${rank}`));
export const AVATARS: readonly string[] = [...NEAPOLITAN, ...FRENCH, 'cards/Joker1', 'cards/Joker2'];

const LINK = /https?:|www\.|\w\.[a-z]{2,}\/|\w\.(?:com|it|net|org|eu|ru|xyz|gg|site|shop|info|biz)\b/iu;
const INVISIBLE = /(?!\u200D)[\p{Cc}\p{Cf}]/gu;

export function hasLink(text: string): boolean {
  return LINK.test(text);
}

export function tidied(text: string): string {
  return text.replace(/\s+/gu, ' ').replace(INVISIBLE, '').trim();
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function slugOf(name: string): string {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ ._'-]+/gu, '-');
}

export function validSlug(slug: string): boolean {
  return SLUG.test(slug);
}

export interface Person {
  readonly name: string;
  readonly avatar: string;
}

export const PRESENCES = ['online', 'playing', 'away'] as const;
export type Presence = (typeof PRESENCES)[number];

export interface Friend extends Person {
  readonly presence: Presence;
}

export interface Invite {
  readonly host: Person;
  readonly game: GameName;
  readonly code: string;
}

export interface Match {
  readonly cup: string;
  readonly title: string;
  readonly game: GameName;
  readonly code: string;
  readonly against: string;
}

export interface Streak {
  readonly days: number;
  readonly best: number;
}

export interface Me {
  readonly profile: Person | null;
  readonly friends: readonly Friend[];
  readonly asking: readonly Person[];
  readonly asked: readonly Person[];
  readonly blocked: readonly Person[];
  readonly invites: readonly Invite[];
  readonly matches: readonly Match[];
  readonly unread: number;
  readonly locked: boolean;
  readonly streak: Streak;
  readonly favourites: readonly string[] | null;
  readonly tastes: Tastes;
}

export interface Standing {
  readonly game: GameName;
  readonly played: number;
  readonly won: number;
  readonly rating: number | null;
  readonly place: number | null;
}

export const BONDS = ['none', 'self', 'friend', 'asked', 'asking', 'blocked'] as const;
export type Bond = (typeof BONDS)[number];

export interface Duels {
  readonly won: number;
  readonly lost: number;
}

export interface Player extends Person {
  readonly bond: Bond;
  readonly cups: number;
  readonly duels: Duels;
  readonly muted: boolean;
  readonly arbiter: boolean;
  readonly standings: readonly Standing[];
}

export interface Rated extends Person {
  readonly place: number;
  readonly rating: number;
  readonly played: number;
  readonly yours: boolean;
}

export interface Post {
  readonly id: number;
  readonly author: Person;
  readonly yours: boolean;
  readonly at: number;
  readonly text: string;
  readonly game: GameName | null;
  readonly cup: string | null;
  readonly code: string | null;
  readonly likes: number;
  readonly liked: boolean;
  readonly reports: number;
  readonly pictures: readonly number[];
}

export interface Thread extends Post {
  readonly replies: readonly Post[];
}

export interface Wall {
  readonly threads: readonly Thread[];
  readonly older: number | null;
  readonly moderator: boolean;
}

export const NOTICE_KINDS = ['asked', 'accepted', 'replied', 'liked', 'invited', 'declined', 'soon', 'turn', 'over', 'void', 'missed', 'absent', 'renamed'] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export interface Notice {
  readonly at: number;
  readonly kind: NoticeKind;
  readonly who: Person | null;
  readonly game: GameName | null;
  readonly cup: string | null;
  readonly title: string | null;
  readonly starts: number | null;
  readonly thread: number | null;
  readonly text: string | null;
  readonly fresh: boolean;
}

export const CUP_STATES = ['open', 'playing', 'over', 'void'] as const;
export type CupState = (typeof CUP_STATES)[number];

export interface CupLine {
  readonly id: string;
  readonly title: string;
  readonly game: GameName;
  readonly starts: number;
  readonly state: CupState;
  readonly entrants: number;
  readonly champion: string | null;
}

export interface Tie {
  readonly round: number;
  readonly slot: number;
  readonly one: string | null;
  readonly other: string | null;
  readonly winner: string | null;
  readonly done: boolean;
  readonly at: number;
  readonly code: string | null;
}

export interface Cup extends CupLine {
  readonly host: Person | null;
  readonly people: readonly Person[];
  readonly ties: readonly Tie[];
  readonly entered: boolean;
  readonly yours: boolean;
  readonly arbiter: boolean;
}

export function favouritesIn(value: unknown): string[] {
  return list(value, MOST_FAVOURITES, path => text(path, TILE));
}

export function agreed(own: readonly string[], kept: readonly string[] | null, shared: boolean): readonly string[] {
  if (kept === null) return own;
  return shared ? kept : [...new Set([...kept, ...own])];
}
