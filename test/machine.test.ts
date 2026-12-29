import assert from 'node:assert/strict';
import test from 'node:test';
import { browserOf, type Machine, readMachine, systemOf, writeMachine } from '../src/machine.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)';

test('browsers are told apart even when they pretend to be another one', () => {
  const agents: readonly (readonly [string, string])[] = [
    [`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 'safari iphone'],
    [`${IPHONE} CriOS/143.0 Mobile/15E148 Safari/604.1`, 'chrome iphone'],
    [`${IPHONE} FxiOS/140.0 Mobile/15E148 Safari/605.1.15`, 'firefox iphone'],
    [`${IPHONE} GSA/390.0 Mobile/15E148 Safari/604.1`, 'google iphone'],
    [`${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/540.0]`, 'facebook iphone'],
    [`${IPHONE} Mobile/15E148`, 'app iphone'],
    [`${IPHONE} OPiOS/16.0 Mobile/15E148 Safari/9537.53`, 'opera iphone'],
    [`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, 'chrome android'],
    [`${ANDROID} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, 'samsung android'],
    ['Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0 Mobile Safari/537.36', 'app android'],
    [`${WINDOWS} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`, 'edge windows'],
    [`${WINDOWS} Chrome/143.0.0.0 Safari/537.36 OPR/120.0`, 'opera windows'],
    [`${MAC} Version/26.0 Safari/605.1.15`, 'safari mac'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', 'firefox linux'],
    ['curl', 'other other'],
  ];
  for (const [agent, expected] of agents) assert.equal(`${browserOf(agent)} ${systemOf(agent, 0)}`, expected, agent);
  assert.equal(systemOf(`${MAC} Version/26.0 Safari/605.1.15`, 5), 'ipad');
  assert.equal(`${browserOf(MAC)} ${systemOf(MAC, 5)}`, 'app ipad');
  assert.equal(systemOf('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 5), 'android');
});

test('what is written about a machine is read back, and anything else is not', () => {
  const machine: Machine = { browser: 'safari', system: 'iphone', screen: { width: 390, height: 844 }, page: { width: 390, height: 664 } };
  assert.equal(writeMachine(machine), 'safari iphone 390x844 390x664');
  assert.deepEqual(readMachine(writeMachine(machine)), machine);
  for (const wrong of ['', 'safari', 'mosaic iphone 1x1 1x1', 'safari amiga 1x1 1x1', 'safari iphone 390x844']) assert.equal(readMachine(wrong), null);
});
