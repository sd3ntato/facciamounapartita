import { below, oneOf, record, text } from '../fields.ts';
import { DEVICES, type Happening, KINDS, LONGEST_DETAIL } from '../visiting.ts';

export const VIEW = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;
export const PAGE = /^\/[a-z0-9/-]{0,40}#?$/u;
export const DETAIL = new RegExp(`^\\P{Cc}{0,${String(LONGEST_DETAIL)}}$`, 'u');
const ROBOT = /bot|crawl|spider|headless|lighthouse|preview/iu;
export const LONGEST = 86_401;
const ROME = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' });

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
