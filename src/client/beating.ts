import { PING, PING_EVERY } from '../queueing.ts';

const ANSWER = 8000;

export function keepBeating(socket: WebSocket, silent: () => void): void {
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const beat = (): void => {
    if (socket.readyState !== WebSocket.OPEN) return;
    clearTimeout(deadline);
    deadline = setTimeout(silent, ANSWER);
    socket.send(PING);
  };
  const woken = (): void => { if (!document.hidden) beat(); };
  const every = setInterval(beat, PING_EVERY);
  document.addEventListener('visibilitychange', woken);
  socket.addEventListener('message', () => { clearTimeout(deadline); });
  socket.addEventListener('close', () => {
    clearInterval(every);
    clearTimeout(deadline);
    document.removeEventListener('visibilitychange', woken);
  });
}
