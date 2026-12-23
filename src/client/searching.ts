import type { Size } from '../game/room.ts';
import { PONG, type QueueMessage, type QueueOrder } from '../queueing.ts';
import { keepBeating } from './beating.ts';
import { device } from './device.ts';
import { markFound } from './found.ts';
import { openTable, queueUrl, tableCode } from './link.ts';
import { listed } from './listing.ts';
import { forgetSeeking, savedGrant, saveSeat } from './memory.ts';
import { send as tellVisit, tell } from './visits.ts';

const RETRY = 3000;

export interface Quest {
  readonly name: string;
  readonly size: Size;
  readonly playing: boolean;
}

export type News = Exclude<QueueMessage, { readonly type: 'matched' }> | { readonly type: 'lost' };

let socket: WebSocket | null = null;

export function wanting(names: readonly string[]): string {
  return `${names.length === 1 ? 'vuole' : 'vogliono'} giocare`;
}

export function described(news: News): string {
  switch (news.type) {
    case 'waiting': return 'cerco un avversario…';
    case 'offered': return `${listed(news.names)} ${wanting(news.names)}`;
    case 'awaiting': return `aspetto la risposta di ${listed(news.names)}…`;
    case 'dropped': return '';
    case 'lost': return 'connessione persa, riprovo…';
    case 'error': return news.message;
  }
}

function send(open: WebSocket, order: QueueOrder): void {
  open.send(JSON.stringify(order));
}

function received(message: QueueMessage, size: Size, hear: (news: News) => void): void {
  if (message.type !== 'matched') {
    hear(message);
    return;
  }
  socket = null;
  const left = tableCode();
  if (left !== null) forgetSeeking(left);
  saveSeat(message.code, message.token);
  tell('found', String(size));
  tellVisit('started', `${String(size)} persone, 0 bot`, size);
  markFound();
  openTable(message.code);
}

export function search(quest: Quest, hear: (news: News) => void): void {
  const { name, size, playing } = quest;
  let ended = false;
  const opened = new WebSocket(queueUrl());
  const lost = (): void => {
    if (socket !== opened || ended) return;
    ended = true;
    opened.close();
    hear({ type: 'lost' });
    setTimeout(() => { if (socket === opened) search(quest, hear); }, RETRY);
  };
  opened.addEventListener('open', () => {
    keepBeating(opened, lost);
    send(opened, { type: playing ? 'seek' : 'queue', name, session: savedGrant()?.session ?? null, size, device: device() });
  });
  opened.addEventListener('message', event => {
    const text = String(event.data);
    if (text !== PONG && socket === opened) received(JSON.parse(text) as QueueMessage, size, hear);
  });
  opened.addEventListener('close', lost);
  socket = opened;
}

export function acceptOffer(): void {
  if (socket?.readyState === WebSocket.OPEN) send(socket, { type: 'accept' });
}

export function stopSearching(): void {
  const open = socket;
  socket = null;
  open?.close();
}
