/** The light of a match: one layer beneath whatever is shown large, and one over everything. */
import { FxCanvas, type Stage } from './canvas.ts';
import type { Spec } from './sprites.ts';

export class Lights implements Stage {
  private under: FxCanvas | null = null;
  private over: FxCanvas | null = null;
  private readonly speed: () => number;

  constructor(speed: () => number) {
    this.speed = speed;
  }
  /** Until both layers are on the page, and for people who want no motion, nothing lights up. */
  mount(under: HTMLCanvasElement, over: HTMLCanvasElement): () => void {
    const [a, b] = [new FxCanvas(under, this.speed), new FxCanvas(over, this.speed)];
    this.under = a;
    this.over = b;
    return () => {
      a.dispose();
      b.dispose();
      this.under = null;
      this.over = null;
    };
  }
  behind(...specs: Spec[]): void {
    this.under?.front(...specs);
  }
  front(...specs: Spec[]): void {
    this.over?.front(...specs);
  }
  during(ms: number, each: (part: number, ms: number) => void): void {
    this.over?.during(ms, each);
  }
}
