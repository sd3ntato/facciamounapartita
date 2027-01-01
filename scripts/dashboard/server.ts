import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { GAMES } from '../../src/game/kin.ts';
import type { GameName } from '../../src/game/rules.ts';
import { read } from './database.ts';
import { type Days, dayOf, daysAsked } from './days.ts';
import { type Doings, doingsByFigure, doingsBySource, sliceOf } from './journeys.ts';
import { render, renderFigures, renderGames, renderGoogle, renderPlayed, renderSlice, renderTrend } from './render.ts';
import type { Rows } from './rows.ts';
import { aloneDuring, gamesDuring, googleOf, summarise, trendOf } from './summary.ts';
import { CLOSEST, slotLabel, WIDEST } from './zoom.ts';

const PORT = 4040;
const HOST = '127.0.0.1';
const page = await readFile(new URL('page.html', import.meta.url));

const HTML = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
const NAMES = [`${HOST}:${String(PORT)}`, `localhost:${String(PORT)}`];

let reading: Promise<Rows> | null = null;
let known: Rows | null = null;

async function fresh(): Promise<Rows> {
  known = await read();
  return known;
}

function shared(): Promise<Rows> {
  reading ??= fresh().finally(() => { reading = null; });
  return reading;
}

function zoomIn(url: URL, chart: 'zoom' | 'google'): number {
  const zoom = Number(url.searchParams.get(chart) ?? Number.NaN);
  if (!Number.isInteger(zoom) || zoom < WIDEST || zoom > CLOSEST) throw new Error(`there is no zoom ${url.search}`);
  return zoom;
}

function gamesIn(url: URL): GameName[] {
  return url.searchParams.getAll('gioco').map(asked => {
    const game = GAMES.find(one => one === asked);
    if (game === undefined) throw new Error(`there is no game ${url.search}`);
    return game;
  });
}

function minutesIn(url: URL, name: string): number {
  const minutes = Number(url.searchParams.get(name) ?? Number.NaN);
  if (!Number.isInteger(minutes) || minutes <= 0) throw new Error(`there is no ${name} in ${url.search}`);
  return minutes;
}

function daysIn(url: URL): Days | null {
  return daysAsked(url.searchParams.get('giorni') ?? '', dayOf(Date.now()));
}

function doingsAmong({ events }: Rows, games: readonly GameName[]): Doings[] {
  return games.length === 0 ? doingsByFigure(events, dayOf(Date.now())) : [];
}

function trendAsked(url: URL, { events }: Rows): string {
  const zoom = zoomIn(url, 'zoom');
  return renderTrend(trendOf(events, Date.now(), zoom), zoom);
}

function googleAsked(url: URL, { events }: Rows): string {
  const zoom = zoomIn(url, 'google');
  return renderGoogle(googleOf(events, Date.now(), zoom), zoom);
}

async function answer(asked: string | undefined): Promise<string | Buffer | null> {
  const url = new URL(`http://${HOST}${asked ?? ''}`);
  switch (url.pathname) {
    case '/': return page;
    case '/dati': {
      const games = gamesIn(url);
      const days = daysIn(url);
      const rows = await shared();
      const shown = summarise(rows, Date.now(), games);
      return render(shown, rows, doingsBySource(rows.events, dayOf(Date.now())), renderFigures(shown, rows, doingsAmong(rows, games)), trendAsked(url, rows), renderGames(gamesDuring(rows.events, days), aloneDuring(rows.events, days), shown), googleAsked(url, rows));
    }
    case '/giochi': {
      const days = daysIn(url);
      const { events } = known ?? await shared();
      return renderPlayed(gamesDuring(events, days), aloneDuring(events, days));
    }
    case '/grafici': {
      const rows = known ?? await shared();
      return `${trendAsked(url, rows)}${googleAsked(url, rows)}`;
    }
    case '/fetta': {
      const from = minutesIn(url, 'da');
      const slot = minutesIn(url, 'minuti');
      const { events } = known ?? await shared();
      return renderSlice(slotLabel({ from, slot }, 0), sliceOf(events, from, slot));
    }
    case '/tabelle': {
      const games = gamesIn(url);
      const rows = known ?? await shared();
      return renderFigures(summarise(rows, Date.now(), games), rows, doingsAmong(rows, games));
    }
    default: return null;
  }
}

createServer((request, response) => {
  if (!NAMES.includes(request.headers.host ?? '')) {
    response.writeHead(403).end();
    return;
  }
  answer(request.url).then(body => {
    response.writeHead(body === null ? 404 : 200, HTML).end(body);
  }, (error: unknown) => {
    console.error(error);
    response.writeHead(500, { ...HTML, 'Content-Type': 'text/plain; charset=utf-8' }).end('il motivo è nel terminale della dashboard');
  });
}).listen(PORT, HOST, () => { console.log(`http://localhost:${String(PORT)}`); });
