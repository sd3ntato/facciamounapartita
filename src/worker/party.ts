import { DurableObject } from 'cloudflare:workers';
import { oneOf, record, text } from '../fields.ts';
import { invalid, refuse } from '../game/errors.ts';
import { TOKEN_PATTERN, token } from '../game/random.ts';
import { LIVE, type Order, type PartyMessage, type PartyName, PARTIES, type Room, type Rules } from '../party/party.ts';
import { emptyRoom, joined, ordered, partyView } from '../party/room.ts';
import { PING, PONG } from '../queueing.ts';
import { answering } from './answering.ts';
import { Budget, MESSAGES } from './budget.ts';
import { afford } from './costs.ts';
import type { Env } from './env.ts';
import { clearWhenIdle } from './keeping.ts';
import { parsed } from './parse.ts';
import { callerOf } from './requests.ts';
import { name, secret } from './seating.ts';
import { accept, addressOf, crowded, live, seatOf, send } from './wire.ts';

const KEY = 'party';
const ONLOOKERS = 12;
const TOO_MANY = 429;
const IDLE = 1000;
const PARTY = '/api/party/';

function orderOf<A>(message: string, act: (body: Record<string, unknown>) => A): Order<A> {
  const body = record(parsed(message, invalid));
  const type = oneOf(body.type, ['join', 'resume', 'leave', 'dismiss', 'act', 'live']);
  if (type === 'join' || type === 'dismiss') return { type, name: name(body.name) };
  if (type === 'resume') return { type, token: secret(body.token) };
  if (type === 'live') return { type, live: text(body.live, LIVE) };
  if (type === 'act') return { type, act: act(record(body.act)) };
  return { type };
}

export abstract class Party<G, A, S> extends DurableObject<Env> {
  private readonly budget = new Budget(MESSAGES);
  private readonly rules: Rules<G, A, S>;
  private room: Room<G>;

  constructor(ctx: DurableObjectState, env: Env, rules: Rules<G, A, S>) {
    super(ctx, env);
    this.rules = rules;
    this.room = emptyRoom(rules);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    void ctx.blockConcurrencyWhile(async () => { this.room = await ctx.storage.get<Room<G>>(KEY) ?? this.room; });
  }

  override fetch(request: Request): Response {
    const address = callerOf(request);
    if (crowded(this.ctx, address, this.rules.most) || this.ctx.getWebSockets().length >= this.rules.most + ONLOOKERS) return new Response('this party has too many connections', { status: TOO_MANY });
    const { client, server } = accept(this.ctx, address);
    this.tell(server, { type: 'version', id: this.env.VERSION.id });
    this.show(null);
    return new Response(null, { status: 101, webSocket: client });
  }

  override webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
    const address = addressOf(this.ctx, socket);
    return answering(this.budget, socket, message, address, async received => {
      const order = orderOf(received, body => this.rules.parse(body));
      if (order.type === 'live') this.relay(socket, order.live);
      else if (order.type === 'resume') this.recognise(socket, order.token);
      else await this.obey(socket, order, address);
    });
  }

  override webSocketClose(socket: WebSocket): void {
    this.show(socket);
  }

  override async alarm(): Promise<void> {
    for (const socket of this.ctx.getWebSockets()) socket.close(IDLE, 'stanza chiusa per inattività');
    this.room = emptyRoom(this.rules);
    await this.ctx.storage.deleteAll();
  }

  private async obey(socket: WebSocket, order: Exclude<Order<A>, { readonly type: 'resume' | 'live' }>, address: string): Promise<void> {
    const payer = seatOf(socket, this.room.guests);
    await afford(this.env, payer === null ? address : `${address} ${String(payer)}`);
    const seat = seatOf(socket, this.room.guests);
    if (order.type === 'join') {
      if (seat !== null) return;
      const own = token();
      this.room = joined(this.rules, this.room, order.name, own);
      this.attach(socket, own);
    } else {
      refuse(seat === null, 'prima siediti');
      if (seat !== null) this.room = ordered(this.rules, this.room, seat, order, this.online(null));
      if (order.type === 'leave') this.attach(socket, null);
    }
    await this.ctx.storage.put(KEY, this.room);
    await clearWhenIdle(this.ctx.storage);
    this.show(null);
  }

  private attach(socket: WebSocket, own: string | null): void {
    socket.serializeAttachment(own);
    this.tell(socket, { type: 'seat', token: own });
  }

  private recognise(socket: WebSocket, own: string | null): void {
    const known = own !== null && TOKEN_PATTERN.test(own) && this.room.guests.some(guest => guest.token === own);
    this.attach(socket, known ? own : null);
    this.show(null);
  }

  private online(leaving: WebSocket | null): ReadonlySet<number> {
    return new Set(live(this.ctx, leaving).map(socket => seatOf(socket, this.room.guests)).filter(seat => seat !== null));
  }

  private tell(socket: WebSocket, message: PartyMessage<S>): void {
    send(socket, message);
  }

  private show(leaving: WebSocket | null): void {
    const online = this.online(leaving);
    for (const socket of live(this.ctx, leaving)) this.tell(socket, { type: 'view', view: partyView(this.rules, this.room, seatOf(socket, this.room.guests), online) });
  }

  private relay(from: WebSocket, news: string): void {
    const seat = seatOf(from, this.room.guests);
    if (seat === null || !this.rules.leads(this.room.game, seat)) return;
    for (const socket of live(this.ctx, from)) this.tell(socket, { type: 'live', seat, live: news });
  }
}

interface Door {
  readonly party: PartyName;
  readonly code: string;
}

export function doorOf(path: string): Door | null {
  if (!path.startsWith(PARTY)) return null;
  const [asked, code, ...rest] = path.slice(PARTY.length).split('/');
  const party = PARTIES.find(known => known === asked);
  return party === undefined || code === undefined || rest.length > 0 || !TOKEN_PATTERN.test(code) ? null : { party, code };
}

const HALLS: Readonly<Record<PartyName, (env: Env, code: string) => Fetcher>> = {
  fiches: (env, code) => env.COUNTERS.getByName(code),
};

export function partyOf(env: Env, { party, code }: Door): Fetcher {
  return HALLS[party](env, code);
}
