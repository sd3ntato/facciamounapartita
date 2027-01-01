import type { Message } from '../protocol.ts';
import type { AnyTable } from '../views.ts';
import { begun, challengeOver, ranked } from './challenging.ts';
import { type TableConnection, useConnection } from './channel.ts';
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
import { heldBack, startReview } from './review/reviewing.ts';
import { Connection } from './socket.ts';
import { disconnected, refused } from './studying.ts';
import { greetTable, heard } from './talking.ts';
import { worded } from './wording.ts';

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
    if (!heldBack(view)) receive(view);
  }
  if (message.type === 'error') {
    if (challengeOver()) unsigned(worded(message.message));
    else rejected({ text: worded(message.message), lasting: true });
    refused(message.message);
  }
  if (message.type === 'recordings') startReview(message.recordings);
  if (message.type === 'ranking') ranked(code, message.ranking);
  if (message.type === 'cursor') showCursor(message.seat, message.pointer);
  if (message.type === 'talk') heard(message.seat, message.talk);
}

function resume(code: string, connection: TableConnection): void {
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
  const connection: TableConnection = new Connection(socketUrl(code), {
    listen: message => { listen(code, message); },
    greet: () => { resume(code, connection); },
    warn: (text, lasting) => { rejected({ text, lasting }); },
    lost: disconnected,
  });
  useConnection(connection);
  connection.open();
}
