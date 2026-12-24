import type { Play } from '../tressette/moves.ts';
import { TRESSETTE } from '../tressette/rules.ts';
import type { Game } from '../tressette/state.ts';
import type { TableView } from '../tressette/table.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

export const TRESSETTE_KIND: Kind<Game, Play, TableView> = { name: 'tressette', rules: TRESSETTE, parse: throwing, fleeting: () => false, mended: room => room };
