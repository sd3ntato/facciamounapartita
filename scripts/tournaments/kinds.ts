export const PLAYED = { burraco: 'burraco', briscola: 'briscola', scala40: 'scala 40' } as const;
export type Played = keyof typeof PLAYED;

export const REGIONS = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', 'Valle d’Aosta', 'Veneto'] as const;
export type Region = (typeof REGIONS)[number];

export interface Dates {
  readonly from: string;
  readonly until: string;
  readonly weekly: boolean;
}

export interface Tournament {
  readonly title: string;
  readonly games: readonly [Played, ...Played[]];
  readonly dates: readonly [Dates, ...Dates[]];
  readonly time: string | null;
  readonly town: string;
  readonly province: string;
  readonly region: Region;
  readonly about: string;
  readonly source: string;
  readonly link: string;
}

export function on(day: string): Dates {
  return { from: day, until: day, weekly: false };
}

export function between(from: string, until: string): Dates {
  return { from, until, weekly: false };
}

export function weekly(from: string, until: string): Dates {
  return { from, until, weekly: true };
}
