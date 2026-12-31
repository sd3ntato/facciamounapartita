import type { Cue } from './cue.ts';

type Voice = (audio: AudioContext, at: number) => void;

let rustle: AudioBuffer | null = null;

function noiseOf(audio: AudioContext): AudioBuffer {
  if (rustle !== null) return rustle;
  const buffer = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  rustle = buffer;
  return buffer;
}

function fading(audio: AudioContext, at: number, peak: number, length: number): GainNode {
  const gain = audio.createGain();
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(audio.destination);
  return gain;
}

function brush(frequency: number, length: number, peak: number): Voice {
  return (audio, at) => {
    const source = audio.createBufferSource();
    source.buffer = noiseOf(audio);
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(fading(audio, at, peak, length));
    source.start(at, 0, length);
  };
}

function notes(frequencies: readonly number[], step: number, peak: number): Voice {
  return (audio, at) => {
    frequencies.forEach((frequency, index) => {
      const start = at + index * step;
      const oscillator = audio.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(fading(audio, start, peak, 0.4));
      oscillator.start(start);
      oscillator.stop(start + 0.4);
    });
  };
}

export const VOICES: Readonly<Record<Cue, Voice>> = {
  draw: brush(2600, 0.09, 0.22),
  discard: brush(1400, 0.06, 0.32),
  meld: brush(900, 0.12, 0.3),
  turn: notes([660, 880], 0.12, 0.05),
  found: notes([784, 988, 1175], 0.1, 0.06),
  word: notes([740], 0, 0.05),
  end: notes([523, 659, 784], 0.14, 0.05),
  chip: brush(4200, 0.05, 0.3),
  wood: brush(1900, 0.035, 0.12),
};
