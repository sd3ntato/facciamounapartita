import { NAME_RULE, validName } from '../../game/naming.ts';
import { token, TOKEN_PATTERN } from '../../game/random.ts';
import { type Order, type PartyMessage, type PartyName, partyPath, type PartyView } from '../../party/party.ts';
import { element, show } from '../dom.ts';
import { keepUp, outrun } from '../freshness.ts';
import { savedName, saveName } from '../memory.ts';
import { handed, shares } from '../sending.ts';
import { Connection } from '../socket.ts';

export interface Gathering<S> {
  readonly party: PartyName;
  readonly inviting: string;
  readonly paint: (view: PartyView<S>) => void;
  readonly heard: (seat: number, live: string) => void;
}

export interface Going<A> {
  readonly act: (act: A) => void;
  readonly order: (order: Order<A>) => void;
  readonly live: (live: string) => void;
  readonly say: (line: string) => void;
}

const LASTING = 4000;
const COPIED = 2000;
const COPY = 'copia il link';

let fading = 0;

function say(line: string, lasting: boolean): void {
  element('said', HTMLElement).textContent = line;
  clearTimeout(fading);
  if (!lasting) fading = window.setTimeout(() => { say('', true); }, LASTING);
}

function seatKey(party: PartyName, code: string): string {
  return `${party}-seat-${code}`;
}

async function share(text: string): Promise<void> {
  const url = location.href;
  if (shares() && await handed({ text, url })) return;
  await navigator.clipboard.writeText(url);
  const button = element('share', HTMLButtonElement);
  button.textContent = 'link copiato';
  setTimeout(() => { button.textContent = COPY; }, COPIED);
}

function wireShare(text: string): void {
  const button = element('share', HTMLButtonElement);
  if (!shares()) button.textContent = COPY;
  button.addEventListener('click', () => {
    share(text).catch((error: unknown) => {
      reportError(error);
      say(`copia tu il link: ${location.href}`, true);
    });
  });
}

function nameTyped(): string | null {
  const input = element('name', HTMLInputElement);
  const name = input.value.trim();
  input.setCustomValidity(validName(name) ? '' : NAME_RULE);
  if (!input.reportValidity()) return null;
  saveName(name);
  return name;
}

export function gather<A, S>({ party, inviting, paint, heard }: Gathering<S>): Going<A> {
  const lastKey = `${party}-last`;
  const asked = location.hash.slice(1);
  let code = TOKEN_PATTERN.test(asked) ? asked : null;
  let connection: Connection<Order<A>, PartyMessage<S>> | null = null;
  let wanted: string | null = null;

  const listen = (message: PartyMessage<S>): void => {
    if (outrun() || code === null) return;
    if (message.type === 'version') keepUp(message.id);
    else if (message.type === 'error') say(message.message, false);
    else if (message.type === 'live') heard(message.seat, message.live);
    else if (message.type === 'view') {
      show('entrance', message.view.you === null);
      show('room', message.view.guests.length > 0);
      paint(message.view);
    } else if (message.token === null) {
      localStorage.removeItem(seatKey(party, code));
      if (wanted === null) return;
      connection?.send({ type: 'join', name: wanted });
      wanted = null;
    } else {
      localStorage.setItem(seatKey(party, code), message.token);
      localStorage.setItem(lastKey, code);
      say('', true);
    }
  };

  const enter = (room: string): void => {
    code = room;
    show('welcome', false);
    show('again', false);
    element('enter', HTMLButtonElement).textContent = 'entra';
    const opened = new Connection<Order<A>, PartyMessage<S>>(`${location.protocol === 'http:' ? 'ws' : 'wss'}://${location.host}${partyPath(party, room)}`, {
      listen,
      greet: () => { opened.send({ type: 'resume', token: localStorage.getItem(seatKey(party, room)) }); },
      warn: say,
      lost: () => undefined,
    });
    connection = opened;
    opened.open();
  };

  const input = element('name', HTMLInputElement);
  input.value = savedName() ?? '';
  input.addEventListener('input', () => { input.setCustomValidity(''); });
  element('entrance', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = nameTyped();
    if (name === null || wanted !== null) return;
    if (connection !== null) {
      connection.send({ type: 'join', name });
      return;
    }
    wanted = name;
    const room = token();
    history.pushState(null, '', `#${room}`);
    enter(room);
  });
  const last = localStorage.getItem(lastKey);
  if (code === null && last !== null && localStorage.getItem(seatKey(party, last)) !== null) {
    element('again', HTMLAnchorElement).href = `#${last}`;
    show('again', true);
  }
  addEventListener('popstate', () => { location.reload(); });
  wireShare(inviting);
  if (code !== null) enter(code);
  return {
    act: act => { connection?.send({ type: 'act', act }); },
    order: order => {
      connection?.send(order);
      if (order.type === 'leave') localStorage.removeItem(lastKey);
    },
    live: live => { connection?.offer({ type: 'live', live }); },
    say: line => { say(line, false); },
  };
}
