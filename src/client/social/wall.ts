import { TITLES } from '../../game/kin.ts';
import { LONGEST_POST, type Post, type Thread } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { read, write } from './asking.ts';
import { forgetDraft, savedDraft } from './drafts.ts';
import { me } from './me.ts';
import { openSocial } from './opening.ts';
import { agoOf, attempt, button, certain, linked, onSubmit, personLink, quiet, say } from './parts.ts';
import { nothing, wallOf } from './shapes.ts';

const draft = savedDraft();
let threads: readonly Thread[] = [];
let older: number | null = null;
let moderator = false;
let answering: number | null = null;
let loading = 0;

async function load(): Promise<void> {
  loading += 1;
  const asked = loading;
  const found = await read('wall', {}, wallOf);
  if (asked !== loading) return;
  ({ threads, older, moderator } = found);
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

function written(post: Post, replying: HTMLElement[]): HTMLElement {
  const { author, at, text, game, cup } = post;
  const member = (me()?.profile ?? null) !== null;
  const box = make('article', '', '');
  const head = make('p', 'head', '');
  const time = make('time', 'grey small', agoOf(at, Date.now()));
  time.dateTime = new Date(at).toISOString();
  head.append(personLink(author), time);
  const foot = make('p', 'foot', '');
  if (game !== null) foot.append(linked(`gioca a ${TITLES[game].toLowerCase()}`, `/${game}`));
  if (cup !== null) foot.append(linked('vai al torneo', `/torneo/${cup}`));
  foot.append(heart(post, member), ...member ? [...replying, ...removal(post)] : []);
  box.append(head, make('p', 'text', text), foot);
  return box;
}

function answer(id: number): HTMLFormElement {
  const form = make('form', 'answer', '');
  const field = make('input', '', '');
  field.type = 'text';
  field.maxLength = LONGEST_POST;
  field.placeholder = 'rispondi…';
  field.ariaLabel = 'risposta';
  field.required = true;
  const send = make('button', '', 'invia');
  form.append(field, send);
  form.addEventListener('submit', event => {
    event.preventDefault();
    attempt(send, async () => {
      await write('post', { text: field.value, parent: id, game: null, cup: null }, nothing);
      answering = null;
      await load();
    });
  });
  return form;
}

function threadOf(thread: Thread): HTMLLIElement {
  const { id, replies } = thread;
  const row = make('li', '', '');
  const toggle = quiet(button('rispondi', 'rispondi', () => {
    answering = answering === id ? null : id;
    paint();
    document.querySelector<HTMLInputElement>('.answer input')?.focus();
  }));
  row.append(written(thread, [toggle]));
  if (replies.length > 0) {
    const under = make('div', 'replies', '');
    under.append(...replies.map(reply => written(reply, [])));
    row.append(under);
  }
  if (answering === id) row.append(answer(id));
  return row;
}

function paint(): void {
  element('posts', HTMLElement).replaceChildren(...threads.map(threadOf));
  show('empty', threads.length === 0);
  show('older', older !== null);
}

const field = element('words', HTMLTextAreaElement);
field.maxLength = LONGEST_POST;
field.value = draft?.text ?? '';
element('older', HTMLButtonElement).addEventListener('click', () => { attempt(element('older', HTMLButtonElement), loadOlder); });
onSubmit('writing', async () => {
  await write('post', { text: field.value, parent: null, game: draft?.game ?? null, cup: draft?.cup ?? null }, nothing);
  forgetDraft();
  field.value = '';
  await load();
});
openSocial(load);
