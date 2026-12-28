import { present, refuse } from '../game/errors.ts';
import { lifted, place, stage, UNFIT } from '../game/laid.ts';
import { makeMeld } from '../scala40/combine.ts';
import { finish } from '../scala40/discard.ts';
import { draw, take, undo } from '../scala40/draw.ts';
import type { Game } from '../scala40/state.ts';
import { playing } from '../scala40/turns.ts';
import type { Play } from './moves.ts';

function close(game: Game, seat: number): void {
  const player = playing(game, seat);
  const laid = game.draft.flatMap(({ cards }) => cards);
  refuse(laid.length !== player.hand.length - 1, 'si cala tutto insieme, solo per chiudere: tocca le carte per riprenderle');
  game.melds = game.draft.map(({ cards }) => present(makeMeld(cards), UNFIT));
  game.places = game.draft.map(({ at }) => at);
  game.draft = [];
  player.hand = player.hand.filter(id => !laid.includes(id));
}

function discard(game: Game, seat: number, id: number): void {
  playing(game, seat);
  refuse(id === game.taken?.card, 'non puoi scartare la carta appena presa dal pozzo');
  game.draft = lifted(game.draft, [id]);
  if (game.draft.length > 0) close(game, seat);
  finish(game, seat, id);
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'undo': return undo(game, seat);
    case 'stage': stage(game, playing(game, seat), move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'discard': discard(game, seat, move.card); return game;
  }
}
