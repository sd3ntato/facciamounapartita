export interface Figure {
  readonly id: number;
  readonly file: string;
  readonly name: string;
}

const DRAWN = [
  { file: 'sole', name: 'il sole' },
  { file: 'luna', name: 'la luna' },
  { file: 'cometa', name: 'la cometa' },
  { file: 'arcobaleno', name: 'l’arcobaleno' },
  { file: 'mongolfiera', name: 'la mongolfiera' },
  { file: 'gondola', name: 'la gondola' },
  { file: 'veliero', name: 'il veliero' },
  { file: 'faro', name: 'il faro' },
  { file: 'mulino', name: 'il mulino' },
  { file: 'castello', name: 'il castello' },
  { file: 'ponte', name: 'il ponte' },
  { file: 'locomotiva', name: 'la locomotiva' },
  { file: 'bicicletta', name: 'la bicicletta' },
  { file: 'lanterna', name: 'la lanterna' },
  { file: 'orologio', name: 'l’orologio' },
  { file: 'chiave', name: 'la chiave' },
  { file: 'ombrello', name: 'l’ombrello' },
  { file: 'campana', name: 'la campana' },
  { file: 'trottola', name: 'la trottola' },
  { file: 'tamburo', name: 'il tamburo' },
  { file: 'chitarra', name: 'la chitarra' },
  { file: 'ventaglio', name: 'il ventaglio' },
  { file: 'corona', name: 'la corona' },
  { file: 'ancora', name: 'l’ancora' },
  { file: 'cappello', name: 'il cappello' },
  { file: 'pesca', name: 'la pesca' },
  { file: 'ciliegie', name: 'le ciliegie' },
  { file: 'uva', name: 'l’uva' },
  { file: 'pera', name: 'la pera' },
  { file: 'fungo', name: 'il fungo' },
  { file: 'tulipano', name: 'il tulipano' },
  { file: 'quadrifoglio', name: 'il quadrifoglio' },
  { file: 'gatto', name: 'il gatto' },
  { file: 'gufo', name: 'il gufo' },
  { file: 'elefante', name: 'l’elefante' },
  { file: 'pesce', name: 'il pesce' },
  { file: 'farfalla', name: 'la farfalla' },
  { file: 'cigno', name: 'il cigno' },
  { file: 'lumaca', name: 'la lumaca' },
  { file: 'lattante', name: 'il lattante' },
] as const;

export const FIGURES: readonly Figure[] = DRAWN.map(({ file, name }, id) => ({ id, file, name }));

export function figure(id: number): Figure {
  const found = FIGURES[id];
  if (found === undefined) throw new Error(`${String(id)} is not a figure`);
  return found;
}
