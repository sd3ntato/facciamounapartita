import { readFile } from 'node:fs/promises';
import { LONGEST_PASSWORD, SHORTEST_PASSWORD } from '../../src/password.ts';
import { filled } from '../template.ts';

interface SocialPage {
  readonly file: string;
  readonly script: string;
  readonly link: string | null;
  readonly title: string;
  readonly description: string;
  readonly found: boolean;
  readonly body: string;
}

const TEMPLATE = new URL('page.html', import.meta.url);

const NAMELESS = '<p id="nameless" hidden><a href="/impostazioni">Scegli il tuo nome</a>: è l’ultimo passo.</p>';

function strangers(why: string): string {
  return `<p id="stranger" class="grey" hidden>${why} <a href="/accedi">accedi</a>. Per giocare non serve.</p>
${NAMELESS}`;
}

function playerCard(heading: string, unknown: string): string {
  return `<div id="card"><span id="face"></span><div><h1 id="named">${heading}</h1><p id="won-cups" class="grey"></p><p id="duels" class="grey"></p></div></div>
${unknown}
<p id="bond" class="choices"></p>
<p id="unplayed" class="grey" hidden>ancora nessuna partita finita</p>
<table id="standings" hidden><thead><tr><th></th><th>giocate</th><th>vinte</th><th>punti</th><th>posto</th></tr></thead><tbody></tbody></table>`;
}

export const SOCIAL_PAGES: readonly SocialPage[] = [
  {
    file: 'bacheca', script: 'wall', link: 'bacheca', found: true,
    title: 'Bacheca',
    description: 'La bacheca di chi gioca online a scala 40, burraco, briscola, scopa, tressette e altri giochi di carte: risultati, sfide e chi cerca una partita.',
    body: `<h1>bacheca</h1>
${strangers('Per scrivere')}
<form id="writing" class="composer" data-member hidden><textarea id="words" rows="2" placeholder="chi gioca stasera?" aria-label="messaggio" required></textarea><p><label id="picking" class="icon" title="immagini" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 16l4.5-4.5L16 19M14 13l2-2 4 4M14.5 8v.1"/></svg><input id="files" type="file" accept="image/*" multiple aria-label="immagini"></label><span id="picked" class="grey small"></span><button class="solid">pubblica</button></p></form>
<p id="empty" class="grey" hidden>ancora nessun messaggio</p>
<p id="alone" hidden><a href="/bacheca">tutta la bacheca</a></p>
<ul id="posts" class="rows"></ul>
<p><button id="older" type="button" hidden>più vecchi</button></p>`,
  },
  {
    file: 'classifica', script: 'ranking', link: 'classifica', found: true,
    title: 'Classifica dei giochi di carte',
    description: 'La classifica di scala 40, burraco, briscola, scopa, tressette e altri giochi di carte: contano solo le partite tra persone.',
    body: `<h1>classifica</h1>
<p class="grey">Si parte da 1500 punti. Contano le partite tra persone, quando tutti al tavolo hanno fatto l’accesso: battere chi è più in alto vale di più. Con la stessa persona ne contano 5 al giorno.</p>
<p id="stranger" hidden></p><p id="nameless" hidden><a href="/impostazioni">Scegli il tuo nome</a> per comparire qui.</p>
<p id="picks" class="choices"></p>
<p id="empty" class="grey" hidden>ancora nessuno: il primo posto è libero</p>
<table id="ranked" hidden><thead><tr><th></th><th>nome</th><th>punti</th><th>partite</th></tr></thead><tbody></tbody></table>`,
  },
  {
    file: 'tornei/online', script: 'cups', link: 'tornei online', found: true,
    title: 'Tornei online di scala 40, burraco, briscola, scopa e tressette',
    description: 'Tornei online gratis di scala 40, burraco, briscola, scopa, tressette e altri giochi di carte: iscriviti o organizza il tuo, a eliminazione diretta.',
    body: `<h1>tornei online</h1>
<p class="grey">In 2 per tavolo, a eliminazione diretta. Sul profilo contano le vittorie dai 4 giocatori in su. Quelli dal vivo sono <a href="/tornei">qui</a>.</p>
<p id="empty" class="grey" hidden>nessun torneo in programma</p>
<ul id="next" class="rows"></ul>
<h2>organizzane uno</h2>
${strangers('Per organizzare o iscriverti')}
<form id="organise" class="fields" data-member hidden><label><span class="grey small">nome</span><input id="title" type="text" minlength="3" maxlength="40" placeholder="coppa del venerdì" required></label><label><span class="grey small">gioco</span><select id="game"></select></label><label><span class="grey small">quando</span><input id="starts" type="datetime-local" required></label><label class="ticked"><input id="playing" type="checkbox" checked> partecipo anch’io</label><button class="solid">crea il torneo</button></form>
<section id="past" hidden><h2>finiti</h2><ul id="ended" class="rows"></ul></section>`,
  },
  {
    file: 'amici', script: 'friends', link: 'amici', found: false,
    title: 'Amici',
    description: 'I tuoi amici su Facciamo una partita: chi è online e chi invitare.',
    body: `<h1>amici</h1>
${strangers('Per avere una lista di amici')}
<div data-member hidden>
<section id="asking" hidden><h2>vogliono essere tuoi amici</h2><ul class="rows"></ul></section>
<p id="alone" class="grey">Aggiungi qualcuno per nome, dalla sua pagina o a fine partita: quando accetta lo trovi qui, vedi se è online e lo inviti a giocare.</p>
<section id="friends" hidden><ul class="rows"></ul></section>
<form id="adding" class="joined"><input id="added" type="text" maxlength="16" placeholder="il suo nome" aria-label="nome" autocomplete="off" required> <button class="solid">aggiungi</button></form>
<section id="asked" hidden><h2>richieste mandate</h2><ul class="rows"></ul></section>
<section id="blocked" hidden><h2>bloccati</h2><ul class="rows"></ul></section>
</div>`,
  },
  {
    file: 'profilo', script: 'player', link: null, found: false,
    title: 'Il tuo profilo',
    description: 'Il tuo profilo, come lo vedono gli altri.',
    body: playerCard('il tuo profilo', strangers('Per avere un profilo')),
  },
  {
    file: 'impostazioni', script: 'settings', link: 'impostazioni', found: false,
    title: 'Impostazioni',
    description: 'Nome, carte, tema e lingua.',
    body: `<h1>impostazioni</h1>
${strangers('Per avere un profilo').replace(/<p id="nameless".*/u, '<p id="nameless" hidden>Scegli un nome e una carta.</p>')}
<form id="profile" hidden><p class="grey small">Il nome e la carta sono pubblici, insieme alle partite giocate e vinte e al posto in classifica. Se entri con Google, il tuo nome di Google non lo vede nessuno.</p>
<p class="joined"><input id="called" type="text" maxlength="16" placeholder="il tuo nome" aria-label="nome" autocomplete="nickname" required><button class="solid">salva</button></p>
<fieldset id="avatars" aria-label="carta"></fieldset></form>
<section><h2>carte</h2><div id="decks"></div></section>
<section><h2>tema</h2><p id="themes" class="switch" role="radiogroup" aria-label="tema"><label><input type="radio" name="theme" value="" checked><span>automatico</span></label><label><input type="radio" name="theme" value="light"><span>chiaro</span></label><label><input type="radio" name="theme" value="dark"><span>scuro</span></label></p></section>
<section><h2>lingua</h2><p id="languages" class="switch" role="radiogroup" aria-label="lingua"><label><input type="radio" name="language" value="" checked><span>automatica</span></label><label><input type="radio" name="language" value="it"><span>italiano</span></label><label lang="en"><input type="radio" name="language" value="en"><span>English</span></label><label lang="fr"><input type="radio" name="language" value="fr"><span>français</span></label></p><p class="grey small">Per ora in inglese ci sono scopa, briscola e belote, in francese la belote. Il resto è in italiano.</p></section>
<form id="renewing" class="fields" hidden><h2>password</h2><p class="grey small">Il nome qui sopra è il tuo username: se lo cambi, entri con quello nuovo.</p>
<label><span class="grey small">adesso</span><input id="current" type="password" autocomplete="current-password" maxlength="${String(LONGEST_PASSWORD)}" required></label><label><span class="grey small">nuova</span><input id="renewed" type="password" autocomplete="new-password" minlength="${String(SHORTEST_PASSWORD)}" maxlength="${String(LONGEST_PASSWORD)}" required></label><button class="solid">cambia password</button><button id="recover" type="button" class="link grey small">nuovo codice di recupero</button></form>
<p id="goodbye" hidden></p>`,
  },
  {
    file: 'accedi', script: 'access', link: null, found: false,
    title: 'Accedi',
    description: 'Entra con Google, oppure con username e password. Per giocare non serve.',
    body: `<div id="gate"><h1>accedi</h1>
<p id="stranger" class="grey" hidden>Serve per amici, bacheca, classifica e tornei online. Per giocare no.</p>
${NAMELESS}
<p data-member hidden>Sei già dentro: <a href="/profilo">il tuo profilo</a></p>
<div id="recovery" hidden><p>Questo è il tuo codice di recupero. Salvalo adesso, non lo mostriamo più: se dimentichi la password serve per riavere l’account.</p>
<p><strong id="recovery-code"></strong></p>
<p><button id="kept" type="button" class="solid">l’ho salvato</button></p></div>
<div id="entering" hidden>
<p id="google"><button id="with-google" type="button" data-label="accedi con Google">accedi con Google</button></p>
<p id="either" class="grey small">oppure</p>
<form id="access" class="fields"><p id="how" class="switch"><label><input id="known" type="radio" name="how" checked><span>ho un account</span></label><label><input id="fresh" type="radio" name="how"><span>sono nuovo</span></label></p>
<label><span class="grey small">username</span><input id="called" type="text" name="username" maxlength="21" autocomplete="username" required></label><label><span class="grey small">password</span><input id="password" type="password" name="password" minlength="${String(SHORTEST_PASSWORD)}" maxlength="${String(LONGEST_PASSWORD)}" autocomplete="current-password" required></label>
<p id="promise" class="grey small" hidden>Lo username lo vedono tutti. La password ha almeno 8 caratteri.</p>
<button id="go" class="solid">entra</button>
<p id="forgotten" class="grey small">Password dimenticata? Scrivici username e codice di recupero a <a href="mailto:sd3ntato-aim@googlegroups.com">sd3ntato-aim@googlegroups.com</a>.</p></form>
</div></div>`,
  },
  {
    file: 'notifiche', script: 'notices', link: null, found: false,
    title: 'Notifiche',
    description: 'Amicizie, risposte, inviti e tornei che ti riguardano.',
    body: `<h1>notifiche</h1>
${strangers('Per ricevere notifiche')}
<div data-member hidden><p id="empty" class="grey" hidden>ancora niente: qui trovi amicizie, risposte, inviti e tornei</p>
<ul id="notices" class="rows"></ul></div>`,
  },
  {
    file: 'giocatori', script: 'player', link: null, found: false,
    title: 'Giocatore',
    description: 'Partite giocate, vinte e posto in classifica.',
    body: playerCard('giocatore', '<p id="stranger" hidden></p><p id="nameless" hidden></p>'),
  },
  {
    file: 'torneo', script: 'cup', link: null, found: false,
    title: 'Torneo online',
    description: 'Un torneo online su Facciamo una partita.',
    body: `<h1 id="named">torneo</h1>
<p id="when"></p>
<p id="host" class="grey"></p>
<p id="status" class="grey"></p>
${strangers('Per partecipare')}
<p id="acts" class="choices"></p>
<div id="bracket"></div>
<section id="entrants" hidden><h2 id="many"></h2><ul id="people" class="rows"></ul></section>`,
  },
];

function links(current: string): string {
  return SOCIAL_PAGES.flatMap(({ file, link }) => (link === null ? [] : [`<a href="/${file}"${file === current ? ' aria-current="page"' : ''}>${link}</a>`])).join('');
}

export async function socialPages(): Promise<{ readonly file: string; readonly html: string }[]> {
  const template = await readFile(TEMPLATE, 'utf8');
  return SOCIAL_PAGES.map(({ file, script, title, description, found, body }) => ({
    file: `${file}.html`,
    html: filled(template, { title, description, body, script, path: file, links: links(file), robots: found ? '' : '<meta name="robots" content="noindex">\n' }),
  }));
}
