import assert from 'node:assert/strict';
import test from 'node:test';
import { between, on, REGIONS, type Tournament, weekly } from '../scripts/tournaments/kinds.ts';
import { TOURNAMENTS, UPDATED } from '../scripts/tournaments/listed.ts';
import { anchor, rowsOf, tournamentsPage, when } from '../scripts/tournaments/page.ts';
import { TOKEN_PATTERN } from '../src/game/random.ts';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

function real(day: string): boolean {
  return DAY.test(day) && new Date(day).toISOString().startsWith(day);
}

test('dates are written as people say them', () => {
  assert.equal(when(on('2026-12-28')), 'lun 28 dic');
  assert.equal(when(between('2026-12-27', '2026-12-29')), '27–29 dic');
  assert.equal(when(between('2027-01-30', '2027-02-01')), '30 gen–1 feb');
  assert.equal(when(weekly('2026-12-28', '2027-05-31')), 'ogni lunedì');
});

test('every listed tournament has real dates still to come, a place and a source, and no phone number', () => {
  assert.ok(real(UPDATED));
  for (const { title, dates, time, town, province, about, source, link } of TOURNAMENTS) {
    for (const { from, until } of dates) assert.ok(real(from) && real(until) && from <= until && until >= UPDATED, `${town} ${from}`);
    assert.ok(time === null || /^([01]\d|2[0-3]):[0-5]\d$/u.test(time), town);
    assert.match(province, /^[A-Z]{2}$/u);
    assert.equal(new URL(link).protocol, 'https:');
    assert.doesNotMatch(link, /["<>]/u);
    for (const text of [title, town, about, source]) assert.ok(text.trim() !== '' && !/[<>&]|(?:\d[ .]?){8,}/u.test(text), text);
  }
});

test('the days of one tournament are sorted among the others of the region', () => {
  const base: Tournament = { title: 'uno', games: ['burraco'], dates: [on('2027-01-18'), on('2027-02-15')], time: '16:00', town: 'Roma', province: 'RM', region: 'Lazio', about: 'uno', source: 'uno', link: 'https://uno.it' };
  const rows = rowsOf('Lazio', [base, { ...base, dates: [on('2027-01-18')], time: '15:00', about: 'due' }, { ...base, region: 'Umbria' }]);
  assert.deepEqual(rows.map(({ tournament, dates }) => `${tournament.about} ${dates.from}`), ['due 2027-01-18', 'uno 2027-01-18', 'uno 2027-02-15']);
});

test('the page has one part and one link for each region with tournaments, and no link looks like a table', async () => {
  const page = await tournamentsPage();
  for (const region of REGIONS) {
    const parts = TOURNAMENTS.some(tournament => tournament.region === region) ? 1 : 0;
    assert.equal(page.split(`<section id="${anchor(region)}"`).length - 1, parts, region);
    assert.equal(page.split(`href="#${anchor(region)}"`).length - 1, parts, region);
    assert.doesNotMatch(anchor(region), TOKEN_PATTERN);
  }
});
