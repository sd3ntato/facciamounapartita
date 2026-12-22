import { invalid } from '../game/errors.ts';
import { DEVICES, type Happening, KINDS, LONGEST_DETAIL } from '../visiting.ts';
import { below, record } from './fields.ts';

const VIEW = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;
const PAGE = /^\/[a-z0-9/]{0,40}#?$/u;
const DETAIL = new RegExp(`^\\P{Cc}{0,${String(LONGEST_DETAIL)}}$`, 'u');
const ROBOT = /bot|crawl|spider|headless|lighthouse|preview/iu;
const LONGEST = 86_401;
const ROME = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' });

function text(value: unknown, shape: RegExp): string {
  if (typeof value !== 'string' || !shape.test(value)) throw invalid();
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T {
  const found = allowed.find(option => option === value);
  if (found === undefined) throw invalid();
  return found;
}

export function happening(value: unknown): Happening {
  const body = record(value);
  return {
    view: text(body.view, VIEW),
    page: text(body.page, PAGE),
    device: oneOf(body.device, DEVICES),
    kind: oneOf(body.kind, KINDS),
    detail: text(body.detail, DETAIL),
    value: below(body.value, LONGEST),
  };
}

export function isRobot(agent: string | null): boolean {
  return agent === null || ROBOT.test(agent);
}

export function dayOf(at: number): string {
  return ROME.format(at);
}
