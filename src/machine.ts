export const BROWSERS = ['saved', 'facebook', 'instagram', 'google', 'samsung', 'edge', 'opera', 'duckduckgo', 'firefox', 'app', 'chrome', 'safari', 'other'] as const;
export type Browser = (typeof BROWSERS)[number];

export const SYSTEMS = ['ipad', 'iphone', 'android', 'windows', 'mac', 'chromeos', 'linux', 'other'] as const;
export type System = (typeof SYSTEMS)[number];

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Machine {
  readonly browser: Browser;
  readonly system: System;
  readonly screen: Size;
  readonly page: Size;
}

const BROWSER_MARKS: readonly (readonly [Browser, RegExp])[] = [
  ['facebook', /FBA[NV]/u],
  ['instagram', /Instagram/u],
  ['google', /GSA\//u],
  ['samsung', /SamsungBrowser/u],
  ['edge', /Edg(?:A|iOS)?\//u],
  ['opera', /OP(?:R|T|X|iOS)\/|Opera/u],
  ['duckduckgo', /DuckDuckGo|Ddg\//u],
  ['firefox', /Firefox|FxiOS/u],
  ['app', /; wv\)|AppleWebKit(?!.*Safari)/u],
  ['chrome', /Chrome|CriOS/u],
  ['safari', /Safari/u],
];
const SYSTEM_MARKS: readonly (readonly [System, RegExp])[] = [
  ['ipad', /iPad/u],
  ['iphone', /iPhone|iPod/u],
  ['android', /Android/u],
  ['windows', /Windows/u],
  ['mac', /Macintosh/u],
  ['chromeos', /CrOS/u],
  ['linux', /Linux/u],
];
const WRITTEN = /^([a-z]+) ([a-z]+) (\d{1,5})x(\d{1,5}) (\d{1,5})x(\d{1,5})$/u;

function marked<Name>(marks: readonly (readonly [Name, RegExp])[], agent: string): Name | 'other' {
  return marks.find(([, mark]) => mark.test(agent))?.[0] ?? 'other';
}

export function browserOf(agent: string): Browser {
  return marked(BROWSER_MARKS, agent);
}

export function systemOf(agent: string, touches: number): System {
  const system = marked(SYSTEM_MARKS, agent);
  if (touches < 2) return system;
  return system === 'mac' ? 'ipad' : system === 'linux' ? 'android' : system;
}

export function writeMachine({ browser, system, screen, page }: Machine): string {
  return `${browser} ${system} ${String(screen.width)}x${String(screen.height)} ${String(page.width)}x${String(page.height)}`;
}

export function readMachine(text: string): Machine | null {
  const [, first, second, ...sizes] = WRITTEN.exec(text) ?? [];
  const browser = BROWSERS.find(known => known === first);
  const system = SYSTEMS.find(known => known === second);
  const [width, height, across, down] = sizes.map(Number);
  if (browser === undefined || system === undefined || width === undefined || height === undefined || across === undefined || down === undefined) return null;
  return { browser, system, screen: { width, height }, page: { width: across, height: down } };
}
