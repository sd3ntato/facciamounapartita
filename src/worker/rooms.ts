import type { Guest } from '../game/gathering.ts';
import { GAMES } from '../game/kin.ts';
import type { RoomCup, Size } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import type { Env } from './env.ts';
import type { Holding } from './holding.ts';

interface Gathering extends Fetcher {
  readonly holding: () => Promise<Holding>;
  readonly conclude: () => Promise<void>;
  readonly gather: (guests: readonly Guest[], size: Size, cup: RoomCup | null) => Promise<string[]>;
}

interface Rooms {
  readonly table: (code: string) => Gathering;
  readonly queue: () => Fetcher;
}

const QUEUE = 'queue';

export function roomsOf(env: Env, game: GameName): Rooms {
  switch (game) {
    case 'scala40': return { table: code => env.TABLES.getByName(code), queue: () => env.QUEUE.getByName(QUEUE) };
    case 'briscola': return { table: code => env.BRISCOLA_TABLES.getByName(code), queue: () => env.BRISCOLA_QUEUE.getByName(QUEUE) };
    case 'scopa': return { table: code => env.SCOPA_TABLES.getByName(code), queue: () => env.SCOPA_QUEUE.getByName(QUEUE) };
    case 'burraco': return { table: code => env.BURRACO_TABLES.getByName(code), queue: () => env.BURRACO_QUEUE.getByName(QUEUE) };
    case 'tressette': return { table: code => env.TRESSETTE_TABLES.getByName(code), queue: () => env.TRESSETTE_QUEUE.getByName(QUEUE) };
    case 'asso-piglia-tutto': return { table: code => env.ASSO_TABLES.getByName(code), queue: () => env.ASSO_QUEUE.getByName(QUEUE) };
    case 'tressette-a-perdere': return { table: code => env.PERDERE_TABLES.getByName(code), queue: () => env.PERDERE_QUEUE.getByName(QUEUE) };
    case 'scopone-scientifico': return { table: code => env.SCOPONE_TABLES.getByName(code), queue: () => env.SCOPONE_QUEUE.getByName(QUEUE) };
    case 'ramino': return { table: code => env.RAMINO_TABLES.getByName(code), queue: () => env.RAMINO_QUEUE.getByName(QUEUE) };
    case 'stoppa': return { table: code => env.STOPPA_TABLES.getByName(code), queue: () => env.STOPPA_QUEUE.getByName(QUEUE) };
    case 'briscola-in-5': return { table: code => env.CHIAMATA_TABLES.getByName(code), queue: () => env.CHIAMATA_QUEUE.getByName(QUEUE) };
    case 'cirulla': return { table: code => env.CIRULLA_TABLES.getByName(code), queue: () => env.CIRULLA_QUEUE.getByName(QUEUE) };
    case 'rubamazzo': return { table: code => env.RUBAMAZZO_TABLES.getByName(code), queue: () => env.RUBAMAZZO_QUEUE.getByName(QUEUE) };
    case 'la-fiera': return { table: code => env.FIERA_TABLES.getByName(code), queue: () => env.FIERA_QUEUE.getByName(QUEUE) };
    case 'canasta': return { table: code => env.CANASTA_TABLES.getByName(code), queue: () => env.CANASTA_QUEUE.getByName(QUEUE) };
    case 'pinnacola': return { table: code => env.PINNACOLA_TABLES.getByName(code), queue: () => env.PINNACOLA_QUEUE.getByName(QUEUE) };
    case 'machiavelli': return { table: code => env.MACHIAVELLI_TABLES.getByName(code), queue: () => env.MACHIAVELLI_QUEUE.getByName(QUEUE) };
    case 'bestia': return { table: code => env.BESTIA_TABLES.getByName(code), queue: () => env.BESTIA_QUEUE.getByName(QUEUE) };
    case 'ramino-pokerato': return { table: code => env.POKERATO_TABLES.getByName(code), queue: () => env.POKERATO_QUEUE.getByName(QUEUE) };
    case 'pinella': return { table: code => env.PINELLA_TABLES.getByName(code), queue: () => env.PINELLA_QUEUE.getByName(QUEUE) };
    case 'dubito': return { table: code => env.DUBITO_TABLES.getByName(code), queue: () => env.DUBITO_QUEUE.getByName(QUEUE) };
    case 'cucu': return { table: code => env.CUCU_TABLES.getByName(code), queue: () => env.CUCU_QUEUE.getByName(QUEUE) };
    case 'sette-e-mezzo': return { table: code => env.SEVEN_TABLES.getByName(code), queue: () => env.SEVEN_QUEUE.getByName(QUEUE) };
    case 'scopa-a-15': return { table: code => env.QUINDICI_TABLES.getByName(code), queue: () => env.QUINDICI_QUEUE.getByName(QUEUE) };
    case 'asino': return { table: code => env.ASINO_TABLES.getByName(code), queue: () => env.ASINO_QUEUE.getByName(QUEUE) };
    case 'uomo-nero': return { table: code => env.UOMO_NERO_TABLES.getByName(code), queue: () => env.UOMO_NERO_QUEUE.getByName(QUEUE) };
    case 'peppa-tencia': return { table: code => env.PEPPA_TABLES.getByName(code), queue: () => env.PEPPA_QUEUE.getByName(QUEUE) };
    case 'trentuno': return { table: code => env.TRENTUNO_TABLES.getByName(code), queue: () => env.TRENTUNO_QUEUE.getByName(QUEUE) };
    case 'zecchinetta': return { table: code => env.ZECCHINETTA_TABLES.getByName(code), queue: () => env.ZECCHINETTA_QUEUE.getByName(QUEUE) };
    case 'telesina': return { table: code => env.TELESINA_TABLES.getByName(code), queue: () => env.TELESINA_QUEUE.getByName(QUEUE) };
    case 'terziglio': return { table: code => env.TERZIGLIO_TABLES.getByName(code), queue: () => env.TERZIGLIO_QUEUE.getByName(QUEUE) };
    case 'terziglio-bolognese': return { table: code => env.BOLOGNESE_TABLES.getByName(code), queue: () => env.BOLOGNESE_QUEUE.getByName(QUEUE) };
    case 'belote': return { table: code => env.BELOTE_TABLES.getByName(code), queue: () => env.BELOTE_QUEUE.getByName(QUEUE) };
    case 'tarocchino': return { table: code => env.TAROCCHINO_TABLES.getByName(code), queue: () => env.TAROCCHINO_QUEUE.getByName(QUEUE) };
    case 'marafone': return { table: code => env.MARAFONE_TABLES.getByName(code), queue: () => env.MARAFONE_QUEUE.getByName(QUEUE) };
  }
}

export interface RoomPath {
  readonly game: GameName;
  readonly rest: string;
}

export function roomPath(path: string): RoomPath {
  const [first = '', ...others] = path.split('/');
  const game = GAMES.find(known => known !== 'scala40' && known === first);
  return game === undefined ? { game: 'scala40', rest: path } : { game, rest: others.join('/') };
}
