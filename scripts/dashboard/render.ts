import { GAMES, TITLES } from '../../src/game/kin.ts';
import { clock, dayOf, longDay } from './days.ts';
import type { Doings, Landed, Landing, Slice, Times } from './journeys.ts';
import type { Presence } from './presence.ts';
import type { Hander } from '../../src/game/recording.ts';
import type { DailyRow, HandRow, PlayRow, PrimerRow, Rows, TapRow } from './rows.ts';
import { type AloneTotals, type Counted, type Course, type DeckUse, type Figures, gameOf, type GameTotals, type Summary, type Trend, type Wandering } from './summary.ts';
import { CLOSEST, slotLabel, type Span, tickEvery, tickLabel, WIDEST } from './zoom.ts';

const NAMES = new Map([...Object.entries(TITLES), ['', 'pagina iniziale'], ['tornei', 'Tornei'], ['solitaire', 'Solitario'], ['pyramid', 'Piramide'], ['spider', 'Spider'], ['spider-1', 'Spider, 1 seme'], ['spider-2', 'Spider, 2 semi'], ['spider-4', 'Spider, 4 semi']]);
const FRAME = 1052;
const HALF = 510;
const NARROWEST = 24;
const LABEL = 100;
const HEIGHT = 140;
const FLOOR = 18;
const CEILING = 14;
const EDGE = 64;

function safe(text: string): string {
  return text.replace(/[&<>"']/gu, found => `&#${String(found.charCodeAt(0))};`);
}

function named(game: string): string {
  return safe(NAMES.get(game) ?? game);
}

type Pair = readonly [string, keyof Figures];

const PEOPLE: readonly Pair[] = [['visite', 'visits'], ['da telefono', 'phones'], ['da computer', 'computers'], ['da tablet', 'tablets'], ['nuovi', 'fresh'], ['tornati da un altro giorno', 'back'], ['col tema scuro', 'dark'], ['accessi', 'signed'], ['dai tornei a un gioco', 'trained'], ['hanno condiviso il sito o una partita', 'shared']];
const PLAYED: readonly Pair[] = [['partite iniziate', 'started'], ['mani finite', 'hands'], ['partite finite', 'over'], ['tempo di gioco', 'played'], ['cercano un avversario', 'searched'], ['lo trovano', 'found'], ['errori', 'errors']];

function length(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes === 0) return `${String(seconds)} s`;
  return minutes < 60 ? `${String(minutes)} min` : `${String(Math.floor(minutes / 60))} h ${String(minutes % 60).padStart(2, '0')}`;
}

function shownAs(key: keyof Figures, figures: Figures): string {
  return key === 'played' ? length(figures.played) : String(figures[key] ?? '–');
}

function byDay(title: string, rows: readonly string[]): string {
  return `<table><thead><tr><th>${title}</th><th>oggi</th><th>ieri</th><th>totale</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function counting(title: string, rows: readonly Counted[]): string {
  return byDay(title, rows.map(({ name, today, yesterday, ever }) => `<tr><th>${safe(name)}</th>${[today, yesterday, ever].map(count => `<td>${String(count)}</td>`).join('')}</tr>`));
}

const DID: readonly (readonly [string, (times: Times) => number])[] = [['iniziano una partita', ({ begun }) => begun], ['ne finiscono una', ({ over }) => over], ['vedono una pagina e vanno via', ({ glanced }) => glanced]];
const LASTING = ['10 s', '1 min', '5 min', '15 min', 'oltre'] as const;
const COLUMN = 30;
const TALLEST = 44;
const ABOVE = 14;

function lasting(title: string, { lasting: counts }: Times): string {
  const most = Math.max(...counts, 1);
  const drawn = counts.map((count, index) => {
    const tall = count / most * TALLEST;
    const middle = String(index * COLUMN + COLUMN / 2);
    return `<rect class="bar" x="${String(index * COLUMN + 2)}" y="${String(ABOVE + TALLEST - tall)}" width="${String(COLUMN - 4)}" height="${String(tall)}" rx="2"/><text class="value" x="${middle}" y="${String(ABOVE + TALLEST - tall - 3)}" text-anchor="middle">${String(count)}</text><text x="${middle}" y="${String(ABOVE + TALLEST + 12)}" text-anchor="middle">${LASTING[index] ?? ''}</text>`;
  });
  return `<figure><figcaption>${title}</figcaption><svg viewBox="0 0 ${String(COLUMN * counts.length)} ${String(ABOVE + TALLEST + 16)}" role="img" aria-label="quanto restano, ${title}">${drawn.join('')}</svg></figure>`;
}

function placed(path: string): string {
  const [first = '', ...rest] = path.split('/').slice(1).map(part => part.replaceAll('-', ' '));
  return safe([NAMES.get(gameOf(path)) ?? `${first.charAt(0).toUpperCase()}${first.slice(1)}`, ...rest].join(', '));
}

function playing({ visits, begun }: Landed): string {
  return visits === 0 ? '–' : `${String(begun)} su ${String(visits)}`;
}

function landing({ page, today, yesterday, ever }: Landing): string {
  return `<tr><th>${placed(page)}</th>${[today, yesterday, ever].map(landed => `<td>${playing(landed)}</td>`).join('')}</tr>`;
}

function doing(scope: string, { name, today, yesterday, ever, landings, games }: Doings): string {
  const row = (label: string, shown: (times: Times) => number): string => `<tr><th>${label}</th>${[today, yesterday, ever].map(times => `<td>${String(shown(times))}</td>`).join('')}</tr>`;
  const played = games.length === 0 ? '' : `<p>i più giocati, in totale: ${games.map(({ page, visits }) => `${named(page)} ${String(visits)}`).join(', ')}</p>`;
  return `<div class="did">${byDay('che cosa fanno', DID.map(([label, count]) => row(label, count)))}<div data-unfolds="${scope} ${safe(name)}">${byDay('quanti giocano su quanti arrivano', landings.map(landing))}<button type="button"></button></div><p>quanto restano: fino a 10 secondi, 1 minuto, 5, 15, oltre</p><div class="lasting">${lasting('oggi', today)}${lasting('ieri', yesterday)}${lasting('totale', ever)}</div>${played}</div>`;
}

function single(title: string, rows: readonly (readonly [string, string])[]): string {
  return `<table><thead><tr><th colspan="2">${title}</th></tr></thead><tbody>${rows.map(([label, value]) => `<tr><th>${label}</th><td>${value}</td></tr>`).join('')}</tbody></table>`;
}

export function renderSlice(when: string, { times, landings, games }: Slice): string {
  const visits = times.visits === 0 ? '' : `<div>${single('che cosa fanno', DID.map(([label, count]) => [label, String(count(times))]))}</div>
<div data-unfolds="fetta">${single('quanti giocano su quanti arrivano', landings.map(landed => [placed(landed.page), playing(landed)]))}<button type="button"></button></div>
<div class="lasting">${lasting('quanto restano', times)}</div>`;
  const begun = games.length === 0 ? '' : `<div>${single('partite iniziate', games.map(({ page, visits: count }) => [named(page), String(count)]))}</div>`;
  return `<h2>${when}: ${String(times.visits)} ${times.visits === 1 ? 'visita' : 'visite'}</h2><div class="sliced">${visits}${begun}</div>`;
}

function doingOf(scope: string, name: string, doings: readonly Doings[]): string {
  return doings.filter(one => one.name === name && one.ever.visits > 0).map(one => doing(scope, one)).join('');
}

function arriving(sources: readonly Counted[], doings: readonly Doings[]): string {
  return byDay('', sources.map(({ name, today, yesterday, ever }) => `<tr tabindex="0"><th>${safe(name)}${doingOf('da', name, doings)}</th>${[today, yesterday, ever].map(count => `<td>${String(count)}</td>`).join('')}</tr>`));
}

function compared(title: string, pairs: readonly Pair[], { today, yesterday, ever }: Pick<Summary, 'today' | 'yesterday' | 'ever'>, doings: readonly Doings[]): string {
  const rows = pairs.map(([label, key]) => `<tr${key === 'errors' && today.errors > 0 ? ' class="wrong"' : ''}><th>${label}${doingOf('tra', key, doings)}</th>${[today, yesterday, ever].map(figures => `<td>${shownAs(key, figures)}</td>`).join('')}</tr>`);
  return byDay(title, rows);
}

function bars(title: string, { span, values }: Course, frame: number): string {
  const step = Math.max(NARROWEST, frame / values.length);
  const width = step * values.length;
  const most = Math.max(...values, 1);
  const room = HEIGHT - FLOOR - CEILING;
  const drawn = values.map((value, index) => {
    if (value === 0) return '';
    const tall = value / most * room;
    const x = index * step;
    const middle = x + step / 2;
    return `<g data-from="${String(span.from + index * span.slot)}"><rect class="hit" x="${String(x)}" y="0" width="${String(step)}" height="${String(HEIGHT - FLOOR)}"/><rect class="bar" x="${String(x + 1)}" y="${String(HEIGHT - FLOOR - tall)}" width="${String(step - 2)}" height="${String(tall)}" rx="2"/><text class="value" x="${String(middle)}" y="${String(HEIGHT - FLOOR - tall - 4)}" text-anchor="middle">${String(value)}</text><text class="when" x="${String(Math.min(Math.max(middle, EDGE), width - EDGE))}" y="${String(HEIGHT - 4)}" text-anchor="middle">${slotLabel(span, index)}</text></g>`;
  });
  const every = tickEvery(span, LABEL / step);
  const ticks = Array.from({ length: Math.ceil(values.length / every) }, (_, tick) => tick * every).map(index => {
    const late = index * step > width - LABEL;
    return `<text class="tick" x="${String(late ? width : index * step)}" y="${String(HEIGHT - 4)}"${late ? ' text-anchor="end"' : ''}>${tickLabel(span, index)}</text>`;
  });
  return `<figure><figcaption>${title}</figcaption><svg width="${String(width)}" height="${String(HEIGHT)}" role="img" aria-label="${title}"><line x1="0" x2="${String(width)}" y1="${String(HEIGHT - FLOOR)}" y2="${String(HEIGHT - FLOOR)}"/>${drawn.join('')}${ticks.join('')}</svg></figure>`;
}

function zoomer(step: number, mark: string, label: string, able: boolean): string {
  return `<button type="button" data-zoom="${String(step)}" aria-label="${label}"${able ? '' : ' disabled'}>${mark}</button>`;
}

function zoomable({ name, slot, from, count }: Span, zoom: number, charts: string): string {
  return `<div class="zoom"><h2>ogni barra: ${name}</h2>${zoomer(-1, '−', 'barre più larghe', zoom > WIDEST)}${zoomer(1, '+', 'barre più strette', zoom < CLOSEST)}</div><div class="strip" data-from="${String(from)}" data-minutes="${String(count * slot)}" data-slot="${String(slot)}">${charts}</div>`;
}

export function renderTrend({ span, visits, started }: Trend, zoom: number): string {
  return `<section id="trend" data-trend="zoom">${zoomable(span, zoom, `${bars('visite', { span, values: visits }, FRAME)}${bars('partite iniziate', { span, values: started }, FRAME)}`)}<div id="slice" hidden></div></section>`;
}

export function renderGoogle(course: Course, zoom: number): string {
  return `<div id="google" data-trend="google">${zoomable(course.span, zoom, bars('arrivi da Google', course, HALF))}</div>`;
}

function listed(rows: readonly string[], empty: string): string {
  return rows.length === 0 ? `<p class="quiet">${empty}</p>` : `<ul>${rows.map(row => `<li>${row}</li>`).join('')}</ul>`;
}

function seated({ page, device, seconds, people, score }: PlayRow): string {
  return `<b>${named(gameOf(page))}</b> <span>${device}, da ${length(seconds)}${people > 1 ? ', tra persone' : ''}</span><small>${safe(score)}</small>`;
}

function now(active: readonly Presence[]): string {
  const plays = active.flatMap(({ play }) => play === null ? [] : [play]).sort((a, b) => b.seconds - a.seconds);
  return `<section id="now" data-active="${String(active.length)}"><div><h2>attivi adesso</h2><strong>${String(active.length)}</strong><p>${String(plays.length)} in partita, ${String(active.length - plays.length)} sul sito</p><p>${String(active.filter(({ seeking }) => seeking).length)} in cerca di un avversario</p></div>${listed(plays.map(seated), 'nessuno sta giocando')}</section>`;
}

export function renderFigures(shown: Summary, { accounts, profiles }: Pick<Rows, 'accounts' | 'profiles'>, doings: readonly Doings[]): string {
  return `<section id="figures"><div class="columns kpi">${compared('persone', PEOPLE, shown, doings)}${compared('partite', PLAYED, shown, [])}</div>
<p class="quiet">${shown.since === null ? '' : `I totali partono dal ${longDay(shown.since)}. `}Account creati finora: ${String(accounts)}. Con un profilo pubblico, cioè nome e carta scelti: ${String(profiles)}.</p></section>`;
}

function choosing(): string {
  const choices = GAMES.map(game => `<label><input type="checkbox" name="gioco" value="${game}">${named(game)}</label>`);
  return `<details id="choice"><summary>tutti i giochi</summary><div><button type="button" id="every">tutti i giochi</button>${choices.join('')}</div></details>`;
}

export function renderPlayed(games: readonly GameTotals[], alone: readonly AloneTotals[]): string {
  return `<table><thead><tr><th></th><th>iniziate</th><th>mani</th><th>finite</th></tr></thead><tbody>${games.map(({ game, started, hands, over }) => `<tr><th>${named(game)}</th><td>${String(started)}</td><td>${String(hands)}</td><td>${String(over)}</td></tr>`).join('')}</tbody></table>
<table><thead><tr><th>solitari</th><th>iniziati</th><th>vinti</th></tr></thead><tbody>${alone.map(({ name, begun, won }) => `<tr><th>${named(name)}</th><td>${String(begun)}</td><td>${String(won)}</td></tr>`).join('')}</tbody></table>`;
}

export function renderGames(games: readonly GameTotals[], alone: readonly AloneTotals[], { at, since }: Pick<Summary, 'at' | 'since'>): string {
  const today = dayOf(at);
  const choices = ['oggi', 'ieri', 'totale', 'periodo'].map(days => `<button type="button" data-days="${days}" aria-pressed="${String(days === 'oggi')}">${days}</button>`);
  return `<section id="games"><h2>giochi</h2><p class="picks">${choices.join('')}</p><p id="period" hidden><label>dal <input type="date" name="from" required value="${since ?? today}"></label> <label>al <input type="date" name="to" required value="${today}"></label></p><div id="played">${renderPlayed(games, alone)}</div></section>`;
}

function tapping(taps: readonly TapRow[]): string {
  if (taps.length === 0) return '<p class="quiet">ancora nessuna partita contata</p>';
  const rows = taps.map(({ game, device, plays, picked, several, aimed, still }) => `<tr><th>${named(game)}, ${device}</th>${[plays, picked, several, aimed, still].map(count => `<td>${String(count)}</td>`).join('')}</tr>`);
  return `<table><thead><tr><th></th>${['partite', 'toccano una carta', 'ne toccano più d’una', 'poi toccano il tavolo o gli scarti', 'non trascinano mai'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

const ARMS = { shown: 'con', hidden: 'senza' } as const;

function priming(primers: readonly PrimerRow[]): string {
  if (primers.length === 0) return '<p class="quiet">ancora nessuna prima partita</p>';
  const rows = primers.map(({ arm, plays, stuck, ended }) => `<tr><th>${ARMS[arm]}</th>${[plays, stuck, ended].map(count => `<td>${String(count)}</td>`).join('')}</tr>`);
  return `<table><thead><tr><th></th>${['prime partite', 'lasciano entro una mossa', 'finiscono'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function wandering(wanderings: readonly Wandering[]): string {
  if (wanderings.length === 0) return '<p class="quiet">ancora nessuna partita finita</p>';
  const rows = wanderings.map(({ arm, endings, left, again }) => `<tr><th>${ARMS[arm]}</th>${[endings, left, again].map(count => `<td>${String(count)}</td>`).join('')}</tr>`);
  return `<table><thead><tr><th></th>${['partite finite', 'passano a un altro gioco', 'giocano ancora'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function dealing(decks: readonly DeckUse[]): string {
  if (decks.length === 0) return '<p class="quiet">ancora nessuna partita contata</p>';
  const rows = decks.map(({ name, played, chosen, wanted, won }) => `<tr><th>${name}</th>${[played, chosen, wanted, won].map(count => `<td>${String(count)}</td>`).join('')}</tr>`);
  return `<table><thead><tr><th></th>${['partite iniziate con queste carte', 'scelto apposta da «cambia aspetto carte»', 'toccato quando è bloccato, da chi non è entrato', 'sbloccato a fine partita'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function daily(dailies: readonly DailyRow[]): string {
  if (dailies.length === 0) return '<p class="quiet">ancora nessuna sfida finita</p>';
  const rows = dailies.map(({ game, today, yesterday, ever, won, signed }) => `<tr><th>${named(game)}</th>${[today, yesterday, ever, won, signed].map(count => `<td>${String(count)}</td>`).join('')}</tr>`);
  return `<table><thead><tr><th>sfide finite</th>${['oggi', 'ieri', 'totale', 'vinte in tutto', 'firmate in classifica, ultima settimana'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

const LEVEL_NAMES: Readonly<Record<Hander, string>> = { easy: 'facile', medium: 'medio', person: 'persone' };

function rivals(hands: readonly HandRow[]): string {
  if (hands.length === 0) return '<p class="quiet">ancora nessuna mano salvata</p>';
  const kinds = [...new Set(hands.map(({ game, bots }) => `${game} ${bots}`))].sort();
  const rows = kinds.map(kind => {
    const ours = hands.filter(({ game, bots }) => `${game} ${bots}` === kind);
    const [{ game, bots }] = ours as [HandRow];
    const count = (test: (hand: HandRow) => boolean): string => `<td>${String(ours.filter(test).length)}</td>`;
    return `<tr><th>${named(game)}, ${LEVEL_NAMES[bots]}</th>${count(() => true)}${count(({ ended }) => ended === 0)}${count(({ won }) => won === 1)}${count(({ won }) => won === 0)}</tr>`;
  });
  return `<table><thead><tr><th></th>${['mani', 'lasciate a metà (si sa dopo una settimana)', 'partite vinte dalle persone', 'vinte dai bot'].map(title => `<th>${title}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

export function render(shown: Summary, { dailies, feedback, hands, taps, primers, reported }: Pick<Rows, 'dailies' | 'feedback' | 'hands' | 'taps' | 'primers' | 'reported'>, doings: readonly Doings[], figures: string, trend: string, games: string, google: string): string {
  return `<header><h1>facciamo una partita</h1>${choosing()}<p class="quiet">aggiornato alle ${clock(shown.at)}</p></header>
${now(shown.active)}
${figures}
${trend}
<div class="columns" id="halves">
${games}
<section class="kpi" id="sources"><h2>da dove arrivano</h2>${arriving(shown.sources, doings)}${google}</section>
</div>
<section id="machines"><h2>con cosa arrivano</h2>${shown.browsers.length === 0 ? '<p class="quiet">ancora nessuno contato</p>' : `<div class="columns kpi">${counting('browser', shown.browsers)}${counting('finestra', shown.windows)}${counting('schermo', shown.screens)}</div>`}</section>
<section><h2>sfida del giorno</h2>${daily(dailies)}</section>
<section><h2>persone contro bot</h2>${rivals(hands)}</section>
<section><h2>toccare o trascinare, ultimi 30 giorni</h2>${tapping(taps)}</section>
<section><h2>spiegazione, alla prima partita</h2>${priming(primers)}</section>
<section><h2>mazzi</h2>${dealing(shown.decks)}</section>
<section><h2>altri giochi, a fine partita</h2>${wandering(shown.wanderings)}</section>
<div class="columns wide">
<section><h2>in diretta</h2>${listed(shown.feed.map(({ at, device, game, text }) => `<time>${clock(at)}</time> <b>${named(game)}</b> <span>${safe(text)}</span><small>${device}</small>`), 'ancora niente, oggi')}</section>
<section><h2>feedback</h2>${listed(feedback.map(({ at, game, text }) => `<time>${dayOf(at)} ${clock(at)}</time> <b>${named(game)}</b> <span>${safe(text)}</span>`), 'nessuno, per ora')}</section>
<section><h2>segnalazioni</h2>${listed(reported.map(({ at, name, text, reports }) => `<time>${dayOf(at)} ${clock(at)}</time> <b>${safe(name)}</b> <span>${safe(text)}</span><small>${String(reports)}</small>`), 'nessuno')}</section>
</div>`;
}
