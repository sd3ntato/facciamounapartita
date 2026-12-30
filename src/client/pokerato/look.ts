import type { PlayerView, TableView } from '../../pokerato/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';

function detail({ chips, standing }: PlayerView, dealing: boolean, playing: boolean): string {
  return [amountOf(chips), ...dealing ? ['mazziere'] : [], ...playing && standing === 'out' ? ['fuori'] : []].join(' · ');
}

export function look({ phase, turn, players, dealer }: TableView): Look {
  const playing = phase === 'draw' || phase === 'play';
  return {
    turn: phase === 'bet' || playing ? turn : null,
    over: phase === 'over',
    places: players.map((player, seat) => ({ cards: player.cards, detail: detail(player, seat === dealer, playing), out: player.standing === 'out', won: 0, swept: [], shown: [] })),
  };
}
