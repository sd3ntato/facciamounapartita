import { TITLES } from '../../game/kin.ts';
import { type Bond, type Me, type Person, type Player, slugOf, type Standing } from '../../social.ts';
import { element, make } from '../dom.ts';
import { listRow } from '../ending.ts';
import { read, write } from './asking.ts';
import { gameChoices } from './inviting.ts';
import { me, refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { button, certain, linked, portrait, quiet, reporting } from './parts.ts';
import { nothing, playerOf, words } from './shapes.ts';

const OWN = '/profilo';
let slug = decodeURIComponent(location.pathname.split('/')[2] ?? '');

function rowOf({ game, played, won, rating, place }: Standing): HTMLTableRowElement {
  return listRow(TITLES[game].toLowerCase(), [String(played), String(won), rating === null ? '–' : String(rating), place === null ? '–' : `${String(place)}°`]);
}

function bond(path: 'friend' | 'block', wanted: boolean): () => Promise<void> {
  return async () => {
    await write(path, { slug, wanted }, nothing);
    await refreshMe();
    await load(true);
  };
}

function hush(wanted: boolean): () => Promise<void> {
  return async () => {
    await write('mute', { slug, wanted }, nothing);
    await load(true);
  };
}

async function rename(): Promise<void> {
  location.replace(`/giocatori/${await write('rename', { slug }, words)}`);
}

function inviting(friend: string): HTMLElement[] {
  const known = me();
  const own = known?.profile?.name;
  if (own === undefined || !(known?.friends ?? []).some(({ name, presence }) => name === friend && presence === 'online')) return [];
  const invite = button('invita a giocare', 'invita un amico', () => { invite.replaceWith(gameChoices(friend, own)); });
  return [invite];
}

function acts(known: Bond, name: string): HTMLElement[] {
  const block = quiet(certain('blocca', 'blocca', bond('block', true)));
  const report = reporting('player', { slug });
  switch (known) {
    case 'self': return [linked('modifica il profilo', '/impostazioni')];
    case 'none': return [button('aggiungi agli amici', 'aggiungi agli amici', bond('friend', true)), block, report];
    case 'asked': return [make('span', 'grey', 'richiesta mandata'), quiet(button('annulla', 'annulla la richiesta', bond('friend', false)))];
    case 'asking': return [button('accetta l’amicizia', 'accetta un amico', bond('friend', true)), quiet(button('rifiuta', 'rifiuta un amico', bond('friend', false))), block];
    case 'friend': return [...inviting(name), make('span', 'grey', 'siete amici'), quiet(certain('togli dagli amici', 'togli un amico', bond('friend', false))), block];
    case 'blocked': return [make('span', 'grey', 'giocatore bloccato'), quiet(button('sblocca', 'sblocca', bond('block', false))), report];
  }
}

function paint({ name, avatar, bond: known, cups, duels: { won, lost }, arbiter, muted, standings }: Player, own: Person | null): void {
  element('named', HTMLHeadingElement).textContent = name;
  element('face', HTMLElement).replaceChildren(portrait(avatar));
  element('won-cups', HTMLParagraphElement).textContent = cups === 0 ? '' : cups === 1 ? 'un torneo vinto' : `${String(cups)} tornei vinti`;
  element('duels', HTMLParagraphElement).textContent = won + lost === 0 || known === 'self' ? '' : `tra voi due: tu ${String(won)}, ${name} ${String(lost)}`;
  element('unplayed', HTMLParagraphElement).hidden = standings.length > 0;
  element('standings', HTMLTableElement).hidden = standings.length === 0;
  const body = element('standings', HTMLTableElement).tBodies[0];
  if (body === undefined) throw new Error('the standings have no body');
  body.replaceChildren(...standings.map(rowOf));
  element('bond', HTMLElement).replaceChildren(...own === null ? [] : acts(known, name), ...arbiter && known !== 'self' ? [quiet(certain('togli il nome', 'togli il nome', rename)), quiet(certain(muted ? 'ridai la parola' : 'togli la parola', 'togli la parola', hush(!muted)))] : []);
}

async function load(member: boolean): Promise<void> {
  const found = await read('player', { slug }, playerOf);
  paint(found, member ? found : null);
}

function open(known: Me | null): Promise<void> {
  const profile = known?.profile ?? null;
  if (location.pathname !== OWN) return load(profile !== null);
  if (profile === null) {
    if (slug !== '') location.reload();
    return Promise.resolve();
  }
  slug = slugOf(profile.name);
  return load(true);
}

if (slug === '' && location.pathname !== OWN) location.replace('/classifica');
else openSocial(open);
