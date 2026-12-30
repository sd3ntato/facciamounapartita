import { atGame, TITLES } from '../../game/kin.ts';
import { LONGEST_POST, OFFICIAL, PICTURES, type Post, type Thread } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { read, write } from './asking.ts';
import { forgetDraft, savedDraft } from './drafts.ts';
import { me } from './me.ts';
import { enlarge, wireEnlarging } from './enlarging.ts';
import { openSocial } from './opening.ts';
import { picturesIn, sendPictures } from './pictures.ts';
import { agoOf, attempt, button, certain, linked, onSubmit, personLink, quiet, say } from './parts.ts';
import { nothing, wallOf } from './shapes.ts';

let draft = savedDraft();
let writer: { readonly id: number; readonly form: HTMLFormElement } | null = null;
let reader = '';
let threads: readonly Thread[] = [];
let older: number | null = null;
let moderator = false;
let loading = 0;

function thread(): Readonly<Record<string, string>> {
  const [, id] = /^#m(\d+)$/u.exec(location.hash) ?? [];
  return id === undefined ? {} : { thread: id };
}

async function load(): Promise<void> {
  loading += 1;
  const asked = loading;
  const found = await read('wall', thread(), wallOf);
  if (asked !== loading) return;
  const last = found.older;
  const kept = last === null ? [] : threads.filter(({ id }) => id < last);
  if (kept.length === 0) ({ older } = found);
  threads = [...found.threads, ...kept];
  ({ moderator } = found);
  paint();
}

async function loadOlder(): Promise<void> {
  if (older === null) throw new Error('there is nothing older');
  const found = await read('wall', { before: String(older) }, wallOf);
  threads = [...threads, ...found.threads];
  ({ older } = found);
  paint();
}

function replaced(id: number, change: (post: Post) => Post): void {
  threads = threads.map(thread => ({ ...thread, ...thread.id === id ? change(thread) : {}, replies: thread.replies.map(reply => (reply.id === id ? change(reply) : reply)) }));
  paint();
}

function dropped(id: number): void {
  threads = threads.filter(thread => thread.id !== id).map(thread => ({ ...thread, replies: thread.replies.filter(reply => reply.id !== id) }));
  paint();
}

function heart({ id, likes, liked }: Post, member: boolean): HTMLElement {
  if (!member) return make('span', 'grey small', likes === 0 ? '' : `♥ ${String(likes)}`);
  const made = quiet(button(`${liked ? '♥' : '♡'}${likes === 0 ? '' : ` ${String(likes)}`}`, 'mi piace', async () => {
    await write('like', { post: id, wanted: !liked }, nothing);
    replaced(id, post => ({ ...post, liked: !liked, likes: likes + (liked ? -1 : 1) }));
  }));
  made.ariaPressed = String(liked);
  made.ariaLabel = `mi piace, ${String(likes)}`;
  return made;
}

function removal({ id, yours, reports }: Post): HTMLElement[] {
  const remove = quiet(certain('elimina', 'elimina', async () => {
    await write('remove', { post: id }, nothing);
    dropped(id);
  }));
  const absolve = quiet(button(`${String(reports)} segnalazioni: va bene così`, 'assolvi', async () => {
    await write('absolve', { post: id }, nothing);
    replaced(id, post => ({ ...post, reports: 0 }));
  }));
  if (moderator) return reports > 0 ? [remove, absolve] : [remove];
  if (yours) return [remove];
  return [quiet(certain('segnala', 'segnala', async () => {
    await write('report', { post: id }, nothing);
    dropped(id);
    say('segnalato, grazie: ci guardiamo noi');
  }))];
}

function shots(pictures: readonly number[]): HTMLElement {
  const box = make('p', 'shots', '');
  box.append(...pictures.map(id => {
    const link = linked('', `${PICTURES}${String(id)}`);
    const shot = make('img', '', '');
    shot.src = link.href;
    shot.alt = 'immagine del messaggio';
    link.append(shot);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      enlarge(shot.src, shot.alt);
    });
    return link;
  }));
  return box;
}

function written(post: Post, replying: HTMLElement[]): HTMLElement {
  const { author, at, text, game, cup, code, pictures } = post;
  const member = (me()?.profile ?? null) !== null;
  const box = make('article', '', '');
  const head = make('p', 'head', '');
  const time = make('time', 'grey small', agoOf(at, Date.now()));
  time.dateTime = new Date(at).toISOString();
  head.append(personLink(author), time);
  const foot = make('p', 'foot', '');
  if (game !== null) foot.append(code === null ? linked(`gioca ${atGame(TITLES[game].toLowerCase())}`, `/${game}`) : linked('siediti al tavolo', `/${game}#${code}`));
  if (cup !== null) foot.append(linked('vai al torneo', `/torneo/${cup}`));
  foot.append(heart(post, member), ...member ? [...replying, ...removal(post)] : []);
  box.append(head, make('p', 'text', text), ...pictures.length === 0 ? [] : [shots(pictures)], foot);
  return box;
}

function answer(id: number): HTMLFormElement {
  const form = make('form', 'answer joined', '');
  const field = make('input', '', '');
  field.type = 'text';
  field.maxLength = LONGEST_POST;
  field.placeholder = 'rispondi…';
  field.ariaLabel = 'risposta';
  field.required = true;
  const send = make('button', 'solid', 'invia');
  form.append(field, send);
  form.addEventListener('submit', event => {
    event.preventDefault();
    attempt(send, async () => {
      await write('post', { text: field.value, parent: id, game: null, cup: null, code: null }, nothing);
      writer = null;
      await load();
    });
  });
  return form;
}

function threadOf(thread: Thread): HTMLLIElement {
  const { id, replies } = thread;
  const row = make('li', '', '');
  const toggle = quiet(button('rispondi', 'rispondi', () => {
    writer = writer?.id === id ? null : { id, form: answer(id) };
    paint();
    document.querySelector<HTMLInputElement>('.answer input')?.focus();
  }));
  row.append(written(thread, [toggle]));
  if (replies.length > 0) {
    const under = make('div', 'replies', '');
    under.append(...replies.map(reply => written(reply, [])));
    row.append(under);
  }
  if (writer?.id === id) row.append(writer.form);
  return row;
}

function paint(): void {
  element('posts', HTMLElement).replaceChildren(...threads.map(threadOf));
  show('empty', threads.length === 0);
  show('older', older !== null);
  show('alone', 'thread' in thread());
}

const field = element('words', HTMLTextAreaElement);
const files = element('files', HTMLInputElement);

function countPicked(): void {
  const picked = files.files?.length ?? 0;
  element('picked', HTMLElement).textContent = picked === 0 ? '' : picked === 1 ? '1 immagine' : `${String(picked)} immagini`;
}

wireEnlarging();
files.addEventListener('change', countPicked);
field.maxLength = LONGEST_POST;
field.value = draft?.text ?? '';
addEventListener('hashchange', () => { location.reload(); });
field.addEventListener('input', () => { if (field.value.trim() === '') draft = null; });
element('older', HTMLButtonElement).addEventListener('click', () => { attempt(element('older', HTMLButtonElement), loadOlder); });
onSubmit('writing', async () => {
  const pictures = await picturesIn(files);
  await write('post', { text: field.value, parent: null, game: draft?.game ?? null, cup: draft?.cup ?? null, code: draft?.code ?? null }, nothing);
  draft = null;
  await sendPictures(pictures);
  if ('thread' in thread()) {
    location.assign('/bacheca');
    return;
  }
  field.value = '';
  files.value = '';
  countPicked();
  await load();
});
openSocial(known => {
  show('picking', known?.profile?.name === OFFICIAL);
  if ((known?.profile ?? null) !== null) forgetDraft();
  const now = JSON.stringify([known?.profile, known?.blocked]);
  if (now === reader && threads.length > 0) return;
  reader = now;
  return load();
});
