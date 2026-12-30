import type { Board } from './board.ts';
import { pauseOf } from './pace.ts';
import { advance } from './robot.ts';

export class Turns<G, P, T> {
  private readonly board: Board<G, P, T>;
  private queue: Promise<unknown> = Promise.resolve();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pause: number | null = null;

  constructor(board: Board<G, P, T>) {
    this.board = board;
  }

  async take<R>(work: () => Promise<R>): Promise<R> {
    try {
      return await this.line(work);
    } finally {
      this.wind();
    }
  }

  wind(): void {
    const wait = pauseOf(this.board.kind.rules, this.board.room);
    if (wait !== this.pause) this.stop();
    if (wait === null || this.timer !== null) return;
    this.pause = wait;
    this.timer = setTimeout(() => { void this.tick(); }, wait);
  }

  private stop(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.pause = null;
  }

  private async tick(): Promise<void> {
    const before = this.board.room;
    try {
      await this.line(() => {
        this.stop();
        return advance(this.board);
      });
    } catch (error) {
      console.error(error);
      if (this.board.room === before) return;
    }
    this.wind();
  }

  private line<R>(work: () => Promise<R>): Promise<R> {
    const done = this.queue.then(work);
    this.queue = done.catch(() => undefined);
    return done;
  }
}
