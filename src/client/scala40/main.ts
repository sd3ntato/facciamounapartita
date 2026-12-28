import { KING } from '../../game/french.ts';
import { advise } from '../../scala40/advise.ts';
import { openLaid } from './opening.ts';

openLaid({
  game: 'scala40',
  lesson: {
    held: [{ rank: KING, suit: 0 }, { rank: KING, suit: 1 }, { rank: KING, suit: 2 }],
    drawn: { rank: KING, suit: 3 },
    kept: { rank: 5, suit: 1 },
    discard: { rank: 7, suit: 3 },
    captions: ['tocca il mazzo per pescare', 'trascina sul tavolo tris e scale: la prima volta servono 40 punti', 'trascina una carta sul pozzo e il turno è finito'],
  },
  advise,
});
