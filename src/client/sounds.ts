import { element } from './dom.ts';
import type { Cue } from './cue.ts';
import { VOICES } from './voices.ts';

const QUIET_KEY = 'scala40-quiet';

let audio: AudioContext | null = null;

function quiet(): boolean {
  return localStorage.getItem(QUIET_KEY) !== null;
}

function context(): AudioContext {
  audio ??= new AudioContext();
  return audio;
}

export function sound(cues: readonly Cue[], delay: number): void {
  if (quiet() || cues.length === 0) return;
  const playing = context();
  if (playing.state !== 'running') return;
  for (const cue of cues) VOICES[cue](playing, playing.currentTime + delay / 1000);
}

function label(): void {
  const button = element('sound', HTMLButtonElement);
  button.classList.toggle('quiet', quiet());
  button.title = quiet() ? 'rimetti i suoni' : 'togli i suoni';
  button.setAttribute('aria-label', button.title);
}

export function wireSound(): void {
  for (const gesture of ['pointerup', 'click']) addEventListener(gesture, () => { if (!quiet()) void context().resume(); });
  element('sound', HTMLButtonElement).addEventListener('click', () => {
    if (quiet()) localStorage.removeItem(QUIET_KEY);
    else localStorage.setItem(QUIET_KEY, 'yes');
    label();
  });
  label();
}
