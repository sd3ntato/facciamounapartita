import type { Play } from '../canasta/moves.ts';
import { CANASTA_RULES } from '../canasta/rules.ts';
import type { Game } from '../canasta/state.ts';
import type { TableView } from '../canasta/table.ts';
import { same } from '../game/common.ts';
import { fleeting } from '../game/laid.ts';
import type { Kind } from './kind.ts';
import { collecting } from './laying.ts';

export const CANASTA_KIND: Kind<Game, Play, TableView> = { name: 'canasta', rules: CANASTA_RULES, parse: collecting, fleeting, mended: same };
