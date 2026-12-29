import type { Play } from '../briscola/moves.ts';
import { BRISCOLA } from '../briscola/rules.ts';
import type { Game } from '../briscola/state.ts';
import type { TableView } from '../briscola/table.ts';
import { same } from '../game/common.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

export const BRISCOLA_KIND: Kind<Game, Play, TableView> = { name: 'briscola', rules: BRISCOLA, parse: throwing, fleeting: () => false, mended: same };
