import type { Play } from '../bestia/moves.ts';
import { BESTIA } from '../bestia/rules.ts';
import type { Game } from '../bestia/state.ts';
import type { TableView } from '../bestia/table.ts';
import { same } from '../game/common.ts';
import type { Kind } from './kind.ts';
import { throwing } from './throwing.ts';

function parse(body: Record<string, unknown>): Play {
  switch (body.type) {
    case 'enter':
    case 'pass':
    case 'change': return { type: body.type };
    default: return throwing(body);
  }
}

export const BESTIA_KIND: Kind<Game, Play, TableView> = { name: 'bestia', rules: BESTIA, parse, fleeting: () => false, mended: same };
