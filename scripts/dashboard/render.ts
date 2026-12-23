import { clock } from './days.ts';
import type { Presence } from './presence.ts';
import type { FeedbackRow, PlayRow } from './rows.ts';
import { gameOf, SLOT, type Summary } from './summary.ts';

const NAMES = new Map([['scala40', 'Scala 40'], ['briscola', 'Briscola'], ['scopa', 'Scopa'], ['burraco', 'Burraco'], ['', 'pagina iniziale']]);
const WIDTH = 960;
const HEIGHT = 120;
const FLOOR = 18;
const CEILING = 14;
const EDGE = 34;

function safe(text: string): string {
  return text.replace(/[&<>"']/gu, found => `&#${String(found.charCodeAt(0))};`);
}

function named(game: string): string {
  return safe(NAMES.get(game) ?? game);
}

function figure(label: string, value: number, note: string): string {
  return `<div><dt>${label}</dt><dd>${String(value)}</dd><p>${note}</p></div>`;
}

function slotTime(index: number): string {
  const minutes = index * SLOT;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function bars(title: string, values: readonly number[]): string {
  const step = WIDTH / values.length;
  const most = Math.max(...values, 1);
  const peak = values.indexOf(most);
  const room = HEIGHT - FLOOR - CEILING;
  const drawn = values.map((value, index) => {
    const tall = value / most * room;
    const x = index * step;
    const shape = value === 0 ? '' : `<rect class="bar" x="${String(x + 1)}" y="${String(HEIGHT - FLOOR - tall)}" width="${String(step - 2)}" height="${String(tall)}" rx="2"/>`;
    const middle = `x="${String(Math.min(Math.max(x + step / 2, EDGE), WIDTH - EDGE))}" text-anchor="middle"`;
    return `<g><rect class="hit" x="${String(x)}" y="0" width="${String(step)}" height="${String(HEIGHT - FLOOR)}"/>${shape}<text class="value" ${middle} y="${String(HEIGHT - FLOOR - tall - 4)}">${String(value)}</text><text class="value" ${middle} y="${String(HEIGHT - 4)}">${slotTime(index)}–${slotTime(index + 1)}</text></g>`;
  });
  const label = peak < 0 ? '' : `<text class="peak" x="${String((peak + 0.5) * step)}" y="${String(CEILING - 4)}" text-anchor="middle">${String(most)}</text>`;
  const hours = [0, 6, 12, 18].map(hour => `<text class="hour" x="${String(hour * 60 / SLOT * step)}" y="${String(HEIGHT - 4)}">${String(hour)}:00</text>`);
  return `<figure><figcaption>${title}</figcaption><svg viewBox="0 0 ${String(WIDTH)} ${String(HEIGHT)}" role="img" aria-label="${title}">${drawn.join('')}<line x1="0" x2="${String(WIDTH)}" y1="${String(HEIGHT - FLOOR)}" y2="${String(HEIGHT - FLOOR)}"/>${label}${hours.join('')}</svg></figure>`;
}

function listed(rows: readonly string[], empty: string): string {
  return rows.length === 0 ? `<p class="quiet">${empty}</p>` : `<ul>${rows.map(row => `<li>${row}</li>`).join('')}</ul>`;
}

function length(seconds: number): string {
  return seconds < 60 ? `${String(seconds)} s` : `${String(Math.floor(seconds / 60))} min`;
}

function playing({ page, device, seconds, people, score }: PlayRow): string {
  return `<b>${named(gameOf(page))}</b> <span>${device}, da ${length(seconds)}${people > 1 ? ', tra persone' : ''}</span><small>${safe(score)}</small>`;
}

function now(active: readonly Presence[]): string {
  const plays = active.flatMap(({ play }) => play === null ? [] : [play]).sort((a, b) => b.seconds - a.seconds);
  return `<section id="now" data-active="${String(active.length)}"><div><h2>attivi adesso</h2><strong>${String(active.length)}</strong><p>${String(plays.length)} in partita, ${String(active.length - plays.length)} sul sito</p><p>${String(active.filter(({ seeking }) => seeking).length)} in cerca di un avversario</p></div>${listed(plays.map(playing), 'nessuno sta giocando')}</section>`;
}

export function render(shown: Summary, feedback: readonly FeedbackRow[]): string {
  const { today, yesterday } = shown;
  const before = (value: number): string => `ieri a quest’ora ${String(value)}`;
  return `<header><h1>facciamo una partita</h1><p class="quiet">aggiornato alle ${clock(shown.at)}</p></header>
${now(shown.active)}
<h2>oggi</h2>
<dl>
${figure('visite', today.visits, before(yesterday.visits))}
${figure('partite iniziate', today.started, before(yesterday.started))}
${figure('partite finite', today.over, before(yesterday.over))}
${figure('hanno cercato un avversario', shown.searched, `e l’hanno trovato in ${String(shown.found)}`)}
${figure('link condivisi', shown.shared, 'o copiati')}
<div class="${shown.errors > 0 ? 'wrong' : ''}"><dt>errori</dt><dd>${String(shown.errors)}</dd></div>
</dl>
${bars('visite, ogni mezz’ora', shown.visits)}
${bars('partite iniziate, ogni mezz’ora', shown.started)}
<div class="columns">
<section><h2>giochi</h2><table><thead><tr><th></th><th>iniziate</th><th>finite</th></tr></thead><tbody>${shown.games.map(({ game, started, over }) => `<tr><th>${named(game)}</th><td>${String(started)}</td><td>${String(over)}</td></tr>`).join('')}</tbody></table></section>
<section><h2>da dove arrivano</h2><table><tbody>${shown.sources.map(({ name, visits }) => `<tr><th>${safe(name)}</th><td>${String(visits)}</td></tr>`).join('')}</tbody></table></section>
</div>
<div class="columns wide">
<section><h2>in diretta</h2>${listed(shown.feed.map(({ at, device, game, text }) => `<time>${clock(at)}</time> <b>${named(game)}</b> <span>${safe(text)}</span><small>${device}</small>`), 'ancora niente, oggi')}</section>
<section><h2>feedback</h2>${listed(feedback.map(({ at, game, text }) => `<time>${clock(at)}</time> <b>${named(game)}</b> <span>${safe(text)}</span>`), 'nessuno, per ora')}</section>
</div>`;
}
