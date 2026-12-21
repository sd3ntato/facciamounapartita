import type { Message } from '../protocol.ts';
import { useConnection } from './channel.ts';
import { element } from './dom.ts';
import { wire } from './controls.ts';
import { showCursor } from './cursors.ts';
import { wireDrag } from './drag.ts';
import { wireGestures } from './gesture.ts';
import { socketUrl, tableCode } from './link.ts';
import { forgetSeat, saveSeat, savedGrant, savedName, savedSeat } from './memory.ts';
import { replay } from './motion.ts';
import { paint } from './screens.ts';
import { Connection } from './socket.ts';
import { receive, rejected } from './receive.ts';
import { afterResuming, startResuming } from './resuming.ts';
import { wireSlide } from './slide.ts';
import { changed, onChange } from './store.ts';
import { wireCursor } from './sharing.ts';
import { wireAccount } from './signin.ts';
import { wireAbsence } from './absence.ts';

function listen(code: string, message: Message): void {
  if (message.type === 'seat' && message.token === null) forgetSeat(code);
  if (message.type === 'seat' && message.token !== null) saveSeat(code, message.token);
  const view = afterResuming(message);
  if (view !== null) receive(view);
  if (message.type === 'error') rejected({ text: message.message, lasting: true });
  if (message.type === 'cursor') showCursor(message.seat, message.pointer);
}

function resume(code: string, connection: Connection): void {
  const token = savedSeat(code);
  const session = savedGrant()?.session ?? null;
  if (token === null && session === null) return;
  startResuming();
  connection.send({ type: 'resume', token, session });
}

addEventListener('hashchange', () => { location.reload(); });
addEventListener('resize', changed);
onChange(paint);
onChange(replay);
wire();
wireGestures();
wireDrag();
wireSlide();
wireCursor();
wireAbsence();
element('name', HTMLInputElement).value = savedName() ?? '';
wireAccount();
const code = tableCode();
if (code !== null) {
  const connection = new Connection(socketUrl(code), message => { listen(code, message); }, () => { resume(code, connection); }, text => { rejected({ text, lasting: false }); });
  useConnection(connection);
  connection.open();
}
paint();
