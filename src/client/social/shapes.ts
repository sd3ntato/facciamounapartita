import { flag, list, maybe, oneOf, record } from '../../fields.ts';
import { GAMES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { BONDS, favouritesIn, type Cup, CUP_STATES, type CupLine, type Invite, type Match, type Me, type Notice, NOTICE_KINDS, type Person, type Player, type Post, PRESENCES, type Rated, type Standing, type Streak, type Tie, type Wall } from '../../social.ts';
import { tastesIn } from '../../tastes.ts';
import type { Placed, Ranking } from '../../ranking.ts';
import { count, whole } from '../shapes.ts';

const MOST = 1000;

export function words(value: unknown): string {
  if (typeof value !== 'string') throw new Error('a text from the server is malformed');
  return value;
}

function game(value: unknown): GameName {
  return oneOf(value, GAMES);
}

function listOf<T>(shape: (value: unknown) => T): (value: unknown) => T[] {
  return value => list(value, MOST, shape);
}

function person(value: unknown): Person {
  const { name, avatar } = record(value);
  return { name: words(name), avatar: words(avatar) };
}

function invite(value: unknown): Invite {
  const { host, game: played, code } = record(value);
  return { host: person(host), game: game(played), code: words(code) };
}

function match(value: unknown): Match {
  const { cup, title, game: played, code, against } = record(value);
  return { cup: words(cup), title: words(title), game: game(played), code: words(code), against: words(against) };
}

const people = listOf(person);

export function nothing(value: unknown): null {
  if (value !== null) throw new Error('the server said more than expected');
  return null;
}

export function profileOf(value: unknown): Person {
  return person(value);
}

function streakOf(value: unknown): Streak {
  const { days, best } = record(value);
  return { days: count(days), best: count(best) };
}

export function meOf(value: unknown): Me {
  const { profile, friends, asking, asked, blocked, invites, matches, unread, locked, streak, favourites, tastes } = record(value);
  return {
    profile: maybe(profile, person),
    friends: listOf(friend => ({ ...person(friend), presence: oneOf(record(friend).presence, PRESENCES) }))(friends),
    asking: people(asking),
    asked: people(asked),
    blocked: people(blocked),
    invites: listOf(invite)(invites),
    matches: listOf(match)(matches),
    unread: count(unread),
    locked: flag(locked),
    streak: streakOf(streak),
    favourites: maybe(favourites, favouritesIn),
    tastes: tastesIn(tastes),
  };
}

function standing(value: unknown): Standing {
  const { game: played, played: games, won, rating, place } = record(value);
  return { game: game(played), played: count(games), won: count(won), rating: maybe(rating, whole), place: maybe(place, count) };
}


export function playerOf(value: unknown): Player {
  const { bond, cups, duels, arbiter, muted, standings } = record(value);
  const { won, lost } = record(duels);
  return { ...person(value), bond: oneOf(bond, BONDS), cups: count(cups), duels: { won: count(won), lost: count(lost) }, arbiter: flag(arbiter), muted: flag(muted), standings: listOf(standing)(standings) };
}

export function rankingOf(value: unknown): Rated[] {
  return listOf(one => {
    const { place, rating, played, yours } = record(one);
    return { ...person(one), place: count(place), rating: whole(rating), played: count(played), yours: flag(yours) };
  })(value);
}

function post(value: unknown): Post {
  const { id, author, yours, at, text, game: played, cup, code, likes, liked, reports, pictures } = record(value);
  return { id: count(id), author: person(author), yours: flag(yours), at: count(at), text: words(text), game: maybe(played, game), cup: maybe(cup, words), code: maybe(code, words), likes: count(likes), liked: flag(liked), reports: count(reports), pictures: listOf(count)(pictures) };
}

export function wallOf(value: unknown): Wall {
  const { threads, older, moderator } = record(value);
  return { threads: listOf(thread => ({ ...post(thread), replies: listOf(post)(record(thread).replies) }))(threads), older: maybe(older, count), moderator: flag(moderator) };
}

function lineOf(value: unknown): CupLine {
  const { id, title, game: played, starts, state, entrants, champion } = record(value);
  return { id: words(id), title: words(title), game: game(played), starts: count(starts), state: oneOf(state, CUP_STATES), entrants: count(entrants), champion: maybe(champion, words) };
}

export function cupsOf(value: unknown): CupLine[] {
  return listOf(lineOf)(value);
}

function tie(value: unknown): Tie {
  const { round, slot, one, other, winner, done, at, code } = record(value);
  return { round: count(round), slot: count(slot), one: maybe(one, words), other: maybe(other, words), winner: maybe(winner, words), done: flag(done), at: count(at), code: maybe(code, words) };
}

export function cupOf(value: unknown): Cup {
  const { host, people: entered, ties, entered: own, yours, arbiter } = record(value);
  return { ...lineOf(value), host: maybe(host, person), people: people(entered), ties: listOf(tie)(ties), entered: flag(own), yours: flag(yours), arbiter: flag(arbiter) };
}

export function noticesOf(value: unknown): Notice[] {
  return listOf(one => {
    const { at, kind, who, game: played, cup, title, starts, thread, text, fresh } = record(one);
    return { at: count(at), kind: oneOf(kind, NOTICE_KINDS), who: maybe(who, person), game: maybe(played, game), cup: maybe(cup, words), title: maybe(title, words), starts: maybe(starts, count), thread: maybe(thread, count), text: maybe(text, words), fresh: flag(fresh) };
  })(value);
}

function placed(value: unknown): Placed {
  const { place, name, avatar, own, other, yours } = record(value);
  return { place: count(place), name: words(name), avatar: maybe(avatar, words), own: whole(own), other: whole(other), yours: flag(yours) };
}

export function dailyOf(value: unknown): Ranking {
  const { day, place, players, own, other, margin, name, best } = record(value);
  return { day: words(day), place: count(place), players: count(players), own: whole(own), other: whole(other), margin: whole(margin), name: maybe(name, words), best: list(best, MOST, placed) };
}
