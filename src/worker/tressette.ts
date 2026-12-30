import { same } from '../game/common.ts';
import type { Play } from '../tressette/moves.ts';
import { PERDERE, TRESSETTE } from '../tressette/rules.ts';
import type { Game } from '../tressette/state.ts';
import type { TableView } from '../tressette/table.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

export const TRESSETTE_KIND: Kind<Game, Play, TableView> = { name: 'tressette', rules: TRESSETTE, parse: throwing, fleeting: () => false, mended: same };

export const PERDERE_KIND: Kind<Game, Play, TableView> = { ...TRESSETTE_KIND, name: 'tressette-a-perdere', rules: PERDERE };
