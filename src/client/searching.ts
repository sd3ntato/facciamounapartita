import type { Size } from '../game/room.ts';
import { type Enqueue, PING, PING_EVERY, PONG, type QueueMessage } from '../queueing.ts';
import { device } from './device.ts';
import { element } from './dom.ts';
import { openTable, queueUrl } from './link.ts';
import { savedGrant, saveSeat } from './memory.ts';

let socket: WebSocket | null = null;

function say(text: string): void {
  element('searched', HTMLParagraphElement).textContent = text;
}

function heard(message: QueueMessage): void {
  if (message.type === 'waiting') say(`cerco giocatori: ${String(message.here)} di ${String(message.size)}`);
  if (message.type === 'error') say(message.message);
  if (message.type !== 'matched') return;
  socket = null;
  saveSeat(message.code, message.token);
  openTable(message.code);
}

export function search(name: string, size: Size): void {
  const opened = new WebSocket(queueUrl());
  say('cerco giocatori…');
  opened.addEventListener('open', () => {
    const beat = setInterval(() => { opened.send(PING); }, PING_EVERY);
    opened.addEventListener('close', () => { clearInterval(beat); });
    const order: Enqueue = { type: 'queue', name, session: savedGrant()?.session ?? null, size, device: device() };
    opened.send(JSON.stringify(order));
  });
  opened.addEventListener('message', event => {
    const text = String(event.data);
    if (text !== PONG) heard(JSON.parse(text) as QueueMessage);
  });
  opened.addEventListener('close', () => { if (socket === opened) say('connessione persa: torna indietro e riprova'); });
  socket = opened;
}

export function stopSearching(): void {
  const open = socket;
  socket = null;
  open?.close();
}
