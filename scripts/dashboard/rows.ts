import type { Hander } from '../../src/game/recording.ts';
import type { Device, Kind } from '../../src/visiting.ts';

export interface EventRow {
  readonly id: number;
  readonly at: number;
  readonly day: string;
  readonly view: string;
  readonly page: string;
  readonly device: Device;
  readonly kind: Kind;
  readonly detail: string;
  readonly value: number;
}

export interface PlayRow {
  readonly id: string;
  readonly at: number;
  readonly view: string;
  readonly page: string;
  readonly device: Device;
  readonly people: number;
  readonly seconds: number;
  readonly ended: number;
  readonly score: string;
}

export interface FeedbackRow {
  readonly id: number;
  readonly at: number;
  readonly game: string;
  readonly text: string;
}

export interface ReportRow {
  readonly at: number;
  readonly name: string;
  readonly text: string;
  readonly reports: number;
}

export interface TapRow {
  readonly game: string;
  readonly device: Device;
  readonly plays: number;
  readonly picked: number;
  readonly several: number;
  readonly aimed: number;
  readonly still: number;
}

export interface PrimerRow {
  readonly arm: 'shown' | 'hidden';
  readonly plays: number;
  readonly stuck: number;
  readonly ended: number;
}

export interface HandRow {
  readonly row: number;
  readonly game: string;
  readonly bots: Hander;
  readonly ended: number;
  readonly won: number | null;
}

export interface DailyRow {
  readonly game: string;
  readonly today: number;
  readonly yesterday: number;
  readonly ever: number;
  readonly won: number;
  readonly signed: number;
}

export interface Rows {
  readonly events: readonly EventRow[];
  readonly plays: readonly PlayRow[];
  readonly feedback: readonly FeedbackRow[];
  readonly taps: readonly TapRow[];
  readonly primers: readonly PrimerRow[];
  readonly hands: readonly HandRow[];
  readonly reported: readonly ReportRow[];
  readonly dailies: readonly DailyRow[];
  readonly accounts: number;
  readonly profiles: number;
}
