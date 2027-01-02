import { atGame, TITLES } from '../../game/kin.ts';
import type { Notice } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { read } from './asking.ts';
import { me, refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { agoOf, hourOf, linked, playerPath, portrait } from './parts.ts';
import { noticesOf } from './shapes.ts';

let reader: string | null = null;

function sentence({ kind, who, game, title, starts, text }: Notice): string {
  const name = who?.name ?? 'qualcuno';
  const played = game === null ? 'carte' : TITLES[game].toLowerCase();
  const cup = title ?? 'torneo';
  switch (kind) {
    case 'asked': return `${name} ti ha chiesto l’amicizia`;
    case 'accepted': return `${name} ha accettato la tua amicizia`;
    case 'replied': return `${name} ha risposto: ${text ?? ''}`;
    case 'liked': return `${name} ha messo mi piace a: ${text ?? ''}`;
    case 'invited': return `${name} ti ha invitato ${atGame(played)}`;
    case 'declined': return `${name} ora non può giocare ${atGame(played)}`;
    case 'soon': return `${cup} comincia alle ${hourOf(starts ?? 0)}: fatti trovare sul sito`;
    case 'turn': return `${cup}: tocca a te contro ${name}`;
    case 'over': return who === null ? `${cup} è finito` : name === me()?.profile?.name ? `${cup}: hai vinto!` : `${cup}: ha vinto ${name}`;
    case 'missed': return `${cup} è cominciato senza di te: all’inizio non c’eri`;
    case 'absent': return `${cup}: non eri al tavolo, passa ${name}`;
    case 'renamed': return `il tuo nome è stato tolto: ora ti chiami ${me()?.profile?.name ?? 'in un altro modo'}, scegline uno nuovo`;
    case 'void': return `${cup} non si è fatto`;
  }
}

function pathOf({ kind, cup, thread, who }: Notice): string {
  if (kind === 'renamed') return '/impostazioni';
  if (cup !== null) return `/torneo/${cup}`;
  if (thread !== null) return `/bacheca#m${String(thread)}`;
  return who === null ? '/' : playerPath(who.name);
}

function row(notice: Notice): HTMLLIElement {
  const line = make('li', notice.fresh ? 'fresh' : '', '');
  const link = linked('', pathOf(notice));
  link.className = 'notice';
  link.dataset.label = `notifica ${notice.kind}`;
  if (notice.who !== null) link.append(portrait(notice.who.avatar));
  link.append(make('span', '', sentence(notice)));
  line.append(link, make('span', 'grey small', agoOf(notice.at, Date.now())));
  return line;
}

async function load(): Promise<void> {
  const found = await read('notices', {}, noticesOf);
  show('empty', found.length === 0);
  element('notices', HTMLElement).replaceChildren(...found.map(row));
  await refreshMe();
}

openSocial(known => {
  const name = known?.profile?.name ?? null;
  if (name === reader && (known?.unread ?? 0) === 0) return;
  reader = name;
  return name === null ? undefined : load();
});
