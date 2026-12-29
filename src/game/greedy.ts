import { best } from './best.ts';

interface Step<Position> {
  readonly after: Position;
}

export function improving<Position, Option extends Step<Position>>(position: Position, options: (position: Position) => readonly Option[], value: (position: Position) => number): Option | null {
  const found = best(options(position), ({ after }) => value(after));
  return found !== null && value(found.after) > value(position) ? found : null;
}

export function settled<Position>(position: Position, options: (position: Position) => readonly Step<Position>[], value: (position: Position) => number): Position {
  const option = improving(position, options, value);
  return option === null ? position : settled(option.after, options, value);
}
