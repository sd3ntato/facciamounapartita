import { atGame, TITLES } from '../game/kin.ts';
import type { Size } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import type { QueueMessage } from '../queueing.ts';
import { device } from './device.ts';
import { markFound } from './found.ts';
import { callQueue, type Heard, type Line } from './line.ts';
import { openTable, tableCode } from './link.ts';
import { listed } from './listing.ts';
import { forgetSeeking, savedGrant, saveSeat } from './memory.ts';
import { companyOf } from './milestones.ts';
import { page } from './page.ts';
import { sendAt, tell } from './visits.ts';
import { worded } from './wording.ts';

export interface Quest {
  readonly game: GameName;
  readonly name: string;
  readonly size: Size;
  readonly playing: boolean;
}

type Matched = Extract<QueueMessage, { readonly type: 'matched' }>;
export type News = Exclude<Heard, { readonly type: 'matched' | 'around' }>;

let line: Line | null = null;

export function wanting(names: readonly string[]): string {
  return `${names.length === 1 ? 'vuole' : 'vogliono'} giocare`;
}

export function described(news: News, game: GameName): string {
  switch (news.type) {
    case 'waiting': return `cerco un avversario${game === page().game ? '' : ` ${atGame(TITLES[game])}`}…`;
    case 'offered': return `${listed(news.names)} ${wanting(news.names)}`;
    case 'awaiting': return `aspetto la risposta di ${listed(news.names)}…`;
    case 'dropped': return '';
    case 'lost': return 'connessione persa, riprovo…';
    case 'error': return worded(news.message);
  }
}

function matched({ code, token, people }: Matched, { game, size }: Quest): void {
  stopSearching();
  const left = tableCode();
  if (left !== null) forgetSeeking(left);
  saveSeat(game, code, token);
  tell('found', String(size));
  sendAt(`/${game}#`, 'started', companyOf(people, size), people);
  markFound();
  openTable(game, code);
}

export function search(quest: Quest, hear: (news: News) => void): void {
  const { game, name, size, playing } = quest;
  line = callQueue(game, () => ({ type: playing ? 'seek' : 'queue', name, session: savedGrant()?.session ?? null, size, device: device() }), heard => {
    if (heard.type === 'matched') matched(heard, quest);
    else if (heard.type !== 'around') hear(heard);
  });
}

export function searching(): boolean {
  return line !== null;
}

export function acceptOffer(): void {
  line?.send({ type: 'accept' });
}

export function stopSearching(): void {
  line?.close();
  line = null;
}
