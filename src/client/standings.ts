import type { Message } from '../protocol.ts';
import type { Ranking } from '../ranking.ts';
import type { AnyTable } from '../views.ts';
import { type TableConnection, useConnection } from './channel.ts';
import { element, make } from './dom.ts';
import { keepUp, outrun } from './freshness.ts';
import { socketUrl } from './link.ts';
import { savedGrant, savedSeat } from './memory.ts';
import { modal } from './modal.ts';
import { renderRanking, unsigned } from './ranking.ts';
import { Connection } from './socket.ts';
import { onChange, store } from './store.ts';
import { disconnected } from './studying.ts';
import { worded } from './wording.ts';

const PATIENCE = 8000;

export type Standings = (code: string) => Promise<void>;

export function wireStandings(ranked: (code: string, ranking: Ranking) => void): Standings {
  const ranking = element('ranking', HTMLElement);
  const place = make('div', '', '');
  const dialog = modal('standings', 'sfida del giorno', 'chiudi la classifica', [place]);
  let open: TableConnection | null = null;
  const leave = (): void => {
    open?.close();
    open = null;
    store.ranking = null;
    element('prize', HTMLElement).before(ranking);
  };
  dialog.addEventListener('close', () => { if (!dialog.open) leave(); });
  onChange(() => { if (open !== null) renderRanking(store.ranking, true); });
  return code => new Promise((resolve, reject) => {
    leave();
    const patience = setTimeout(() => {
      leave();
      reject(new Error('the ranking did not come'));
    }, PATIENCE);
    const listen = (message: Message<AnyTable>): void => {
      if (outrun()) return;
      if (message.type === 'version') keepUp(message.id);
      if (message.type === 'error') unsigned(worded(message.message));
      if (message.type !== 'ranking') return;
      clearTimeout(patience);
      if (ranking.parentElement !== place) place.append(ranking);
      ranked(code, message.ranking);
      if (!dialog.open) dialog.showModal();
      resolve();
    };
    const connection: TableConnection = new Connection(socketUrl(code), {
      listen,
      greet: () => { connection.send({ type: 'resume', token: savedSeat(code), session: savedGrant()?.session ?? null }); },
      warn: unsigned,
      lost: disconnected,
    });
    open = connection;
    useConnection(connection);
    connection.open();
  });
}
