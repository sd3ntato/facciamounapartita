import type { Message } from '../protocol.ts';
import type { AnyTable } from '../views.ts';
import { begun, challengeOver, ranked } from './challenging.ts';
import { useConnection } from './channel.ts';
import { breakContinuity } from './continuity.ts';
import { showCursor } from './cursors.ts';
import { keepUp, outrun } from './freshness.ts';
import { socketUrl } from './link.ts';
import { forgetSeat, saveSeat, savedGrant, savedSeat } from './memory.ts';
import { page } from './page.ts';
import { planned } from './plan.ts';
import { unsigned } from './ranking.ts';
import { receive, rejected } from './receive.ts';
import { afterResuming, startResuming } from './resuming.ts';
import { Connection } from './socket.ts';
import { refused } from './studying.ts';
import { greetTable, heard } from './talking.ts';

function listen(code: string, message: Message<AnyTable>): void {
  if (outrun()) return;
  if (message.type === 'version') {
    keepUp(message.id);
    return;
  }
  if (message.type === 'seat' && message.token === null) forgetSeat(code);
  if (message.type === 'seat' && message.token !== null) {
    const newcomer = savedSeat(code) === null;
    saveSeat(page().game, code, message.token);
    if (newcomer) greetTable();
  }
  const view = afterResuming(message);
  if (view !== null) {
    begun(code, view);
    receive(view);
  }
  if (message.type === 'error') {
    if (challengeOver()) unsigned(message.message);
    else rejected({ text: message.message, lasting: true });
    refused(message.message);
  }
  if (message.type === 'ranking') ranked(code, message.ranking);
  if (message.type === 'cursor') showCursor(message.seat, message.pointer);
  if (message.type === 'talk') heard(message.seat, message.talk);
}

function resume(code: string, connection: Connection): void {
  breakContinuity();
  const token = savedSeat(code);
  const session = savedGrant()?.session ?? null;
  if (token !== null || session !== null) {
    startResuming();
    connection.send({ type: 'resume', token, session });
  }
  for (const order of planned(code)) connection.send(order);
  if (token !== null) greetTable();
}

export function joinTable(code: string): void {
  const connection = new Connection(socketUrl(code), message => { listen(code, message); }, () => { resume(code, connection); }, (text, lasting) => { rejected({ text, lasting }); });
  useConnection(connection);
  connection.open();
}
