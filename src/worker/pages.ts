import { ofGame, TITLES } from '../game/kin.ts';
import { CUP_ID, slugOf, validSlug } from '../social.ts';
import type { Env } from './env.ts';
import { cupLine } from './social/cups.ts';

const SITE = 'https://facciamounapartita.it';
export const PLAYERS = '/giocatori/';
export const CUP = '/torneo/';

interface Words {
  readonly path: string;
  readonly title: string;
  readonly heading: string;
  readonly description: string;
}

async function filled(env: Env, origin: string, shell: string, { path, title, heading, description }: Words): Promise<Response> {
  const page = await env.ASSETS.fetch(new URL(shell, origin));
  const content = (text: string) => ({ element: (found: Element) => { found.setAttribute('content', text); } });
  const address = `${SITE}${path}`;
  return new HTMLRewriter()
    .on('title', { element: found => { found.setInnerContent(`${title} – Facciamo una partita`); } })
    .on('h1', { element: found => { found.setInnerContent(heading); } })
    .on('meta[name=description]', content(description))
    .on('meta[property="og:title"]', content(title))
    .on('meta[property="og:description"]', content(description))
    .on('link[rel=canonical]', { element: found => { found.setAttribute('href', address); } })
    .on('meta[name=robots]', { element: found => { found.remove(); } })
    .transform(page);
}

async function missing(env: Env, origin: string): Promise<Response> {
  const page = await env.ASSETS.fetch(new URL('/404', origin));
  return new Response(page.body, { status: 404, headers: page.headers });
}

function asked(url: URL, before: string): string | null {
  try {
    return decodeURIComponent(url.pathname.slice(before.length));
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }
}

export async function playerPage(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const wanted = asked(url, PLAYERS);
  const slug = wanted === null ? '' : slugOf(wanted);
  const name = validSlug(slug) ? await env.DB.prepare('SELECT name FROM profiles WHERE slug = ?').bind(slug).first<string>('name') : null;
  if (name === null) return missing(env, url.origin);
  if (slug !== wanted) return Response.redirect(`${url.origin}${PLAYERS}${slug}`, 301);
  return filled(env, url.origin, '/giocatori', { path: `${PLAYERS}${slug}`, title: name, heading: name, description: `${name} gioca a carte su Facciamo una partita: partite giocate, vinte e posto in classifica.` });
}

export async function cupPage(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const id = asked(url, CUP) ?? '';
  const found = CUP_ID.test(id) ? await cupLine(env.DB, id) : null;
  if (found === null) return missing(env, url.origin);
  const when = new Date(found.starts).toLocaleString('it-IT', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return filled(env, url.origin, '/torneo', { path: `${CUP}${id}`, title: `${found.title}, torneo ${ofGame(TITLES[found.game].toLowerCase())}`, heading: found.title, description: `Torneo online ${ofGame(TITLES[found.game].toLowerCase())}, ${when}. Gratis, senza pubblicità, dal browser.` });
}
