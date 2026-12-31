import type { TableView } from '../../asino/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { pairName } from './names.ts';

export function note(view: AnyView, { game, phase, turn, source, pull, players }: TableView): string {
  const { you } = view;
  if (phase === 'over') return 'partita finita';
  if (phase === 'pairing') return 'via tutte le coppie';
  if (phase === 'shown') {
    const [mate] = pull?.pair ?? [];
    if (pull === null || mate === undefined) throw new Error('no pair has been shown');
    return `${pull.seat === you ? 'fai' : `${seatName(view, pull.seat)} fa`} coppia: ${pairName(game, mate)}`;
  }
  if (source === null) throw new Error('nobody offers any card');
  if (turn === you) return `tocca a te: pesca una carta da ${seatName(view, source)}`;
  if (source === you) return `${seatStatus(view, turn)} pesca da te${entry(players, you, 'player').cards > 1 ? ': tocca una tua carta per metterla in mostra' : ''}`;
  return `${seatStatus(view, turn)} pesca da ${seatName(view, source)}`;
}
