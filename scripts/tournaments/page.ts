import { readFile } from 'node:fs/promises';
import { filled } from '../template.ts';
import { type Dates, type Played, PLAYED, type Region, REGIONS, type Tournament } from './kinds.ts';
import { TOURNAMENTS, UPDATED } from './listed.ts';

interface Row {
  readonly tournament: Tournament;
  readonly dates: Dates;
}

const TEMPLATE = new URL('page.html', import.meta.url);

function written(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', ...options }).format(new Date(day));
}

export function when({ from, until, weekly }: Dates): string {
  if (weekly) return `ogni ${written(from, { weekday: 'long' })}`;
  if (from === until) return written(from, { weekday: 'short', day: 'numeric', month: 'short' });
  const first = from.slice(0, 7) === until.slice(0, 7) ? written(from, { day: 'numeric' }) : written(from, { day: 'numeric', month: 'short' });
  return `${first}–${written(until, { day: 'numeric', month: 'short' })}`;
}

export function anchor(region: Region): string {
  return region.toLowerCase().replaceAll(/[ ’]/gu, '-');
}

function row({ tournament: { title, games, time, town, province, about, source, link }, dates }: Row): string {
  const hour = time === null ? '' : `<span>${time}</span>`;
  return `<li data-games="${games.join(' ')}" data-until="${dates.until}"><p class="when"><time datetime="${dates.from}">${when(dates)}</time>${hour}</p><div><h3>${title}</h3><p>${town} (${province})</p><p>${about}</p><p class="grey">${games.map(game => PLAYED[game]).join(' e ')} · <a href="${link}" rel="nofollow">${source}</a></p></div></li>`;
}

export function rowsOf(region: Region, tournaments: readonly Tournament[]): Row[] {
  return tournaments
    .filter(tournament => tournament.region === region)
    .flatMap(tournament => tournament.dates.map(dates => ({ tournament, dates })))
    .sort((one, other) => `${one.dates.from}${one.tournament.time ?? ''}`.localeCompare(`${other.dates.from}${other.tournament.time ?? ''}`));
}

export async function tournamentsPage(): Promise<string> {
  const regions = REGIONS.map(region => ({ region, rows: rowsOf(region, TOURNAMENTS) })).filter(({ rows }) => rows.length > 0);
  return filled(await readFile(TEMPLATE, 'utf8'), {
    updated: written(UPDATED, { day: 'numeric', month: 'long', year: 'numeric' }),
    picks: (Object.keys(PLAYED) as Played[]).map(game => `<button type="button" data-pick="${game}" aria-pressed="false">${PLAYED[game]}</button>`).join(''),
    links: regions.map(({ region }) => `<a href="#${anchor(region)}">${region}</a>`).join(' '),
    regions: regions.map(({ region, rows }) => `<section id="${anchor(region)}" class="region"><h2>${region}</h2><ul>${rows.map(row).join('\n')}</ul></section>`).join('\n'),
  });
}
