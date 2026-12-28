/** Carrying a card, or drawing the arrow of an attack, from the moment it is taken up to where it is put. */
import type { RefObject } from 'react';
import type { Point, Pose } from '../core/frame.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import { type Goal, type Target, targetKey } from '../modes/types.ts';
import type { ShownMatch } from '../state/shownMatch.ts';
import type { Ui } from '../state/ui.ts';
import { aim } from '../table/Arrow.tsx';
import type { Mover } from '../table/mover.ts';

const DRAGGED_Z = 1300;

export interface DragParts {
  arrow: RefObject<HTMLElement | null>;
  layout: RefObject<Layout | null>;
  movers: Map<number, Mover>;
  match: ShownMatch;
  ui: Ui;
}

export class Drag {
  private readonly parts: DragParts;
  private readonly uid: number;
  private readonly mover: Mover | null;
  /** Cards follow the pointer; an attack draws an arrow instead. */
  private readonly from: Point | null;
  private readonly touch: boolean;
  private goals: Goal[];
  private pointer: Point;
  private pose: Pose;
  private frame: number;
  private at = performance.now();

  /** Takes a card up, if there is anywhere it could go. */
  static start(parts: DragParts, uid: number, pointer: Point, touch: boolean): Drag | null {
    return parts.match.pickUp(uid) ? new Drag(parts, uid, pointer, touch) : null;
  }

  private constructor(parts: DragParts, uid: number, pointer: Point, touch: boolean) {
    this.parts = parts;
    this.uid = uid;
    this.touch = touch;
    this.pointer = pointer;
    const { match, ui, arrow, layout, movers } = parts;
    this.goals = match.goalsFor(uid);
    const attacks = match.question()?.d.kind === 'battle';
    const { frame } = layout.current!;
    const place = attacks ? placeOf(layout.current!, uid) : undefined;
    this.from = place ? { x: place.x, y: place.y } : null;
    this.mover = attacks ? null : (movers.get(uid) ?? null);
    this.pose = this.mover?.pickUp(Math.round(frame.w * 1.1), DRAGGED_Z) ?? { ...pointer, w: 1, r: 0 };
    if (this.from && arrow.current) {
      arrow.current.style.display = 'block';
      aim(arrow.current, this.from, pointer);
    }
    ui.setState({ dragging: uid, focus: null, hovered: null, over: null });
    this.frame = requestAnimationFrame(this.step);
  }

  /** The card trails the pointer a little and leans into the movement, like something with weight. */
  private readonly step = (now: number): void => {
    const { mover, pointer, pose } = this;
    if (mover) {
      const { frame } = this.parts.layout.current!;
      const wanted = { x: pointer.x, y: pointer.y - (this.touch ? frame.h * 0.5 : 0) };
      const ease = 1 - Math.exp(-Math.min(50, now - this.at) / 42);
      const [dx, dy] = [wanted.x - pose.x, wanted.y - pose.y];
      const lean = Math.max(-11, Math.min(11, dx * 0.16));
      this.pose = {
        x: pose.x + dx * ease,
        y: pose.y + dy * ease,
        w: pose.w + (frame.w * 1.1 - pose.w) * ease,
        r: pose.r + (lean - pose.r) * ease,
      };
      mover.follow(this.pose);
    }
    this.at = now;
    this.frame = requestAnimationFrame(this.step);
  };

  move(pointer: Point): void {
    const { match, ui, arrow } = this.parts;
    this.pointer = pointer;
    // The question may only have arrived while the card was already in the air.
    this.goals = match.goalsFor(this.uid);
    const goal = this.goal();
    const over = goal ? targetKey(goal.at) : null;
    if (ui.getState().over !== over) ui.setState({ over });
    if (this.from && arrow.current)
      aim(arrow.current, this.from, (goal && this.circleOf(goal.at)) ?? pointer);
  }

  /** Puts the card where it is now, if it may go there, or back to where it came from. */
  end(where: 'here' | 'back'): void {
    const { match, ui, arrow, layout } = this.parts;
    const { mover } = this;
    cancelAnimationFrame(this.frame);
    const goal = where === 'here' ? this.goal() : null;
    if (arrow.current) arrow.current.style.display = 'none';
    ui.setState({ dragging: null, over: null });
    const stays = goal !== null && match.drop(this.uid, goal.at);
    const spot = goal && stays ? this.circleOf(goal.at) : null;
    if (spot) mover?.letGo(160, { x: spot.x, y: spot.y, w: layout.current!.frame.w, r: 0 });
    // Give the table a moment to take in what changed, so that the card heads for its new place at once.
    else requestAnimationFrame(() => requestAnimationFrame(() => mover?.letGo(240)));
  }

  private circleOf(at: Target): Point | null {
    if (at.on !== 'circle') return null;
    const { circles } = this.parts.layout.current!;
    return circles.find((c) => c.side === at.side && c.circle === at.circle) ?? null;
  }

  /** The place under the card or under the tip of the arrow: the nearest circle, or else one of the wide places. */
  private goal(): Goal | null {
    const { frame } = this.parts.layout.current!;
    const { pointer } = this;
    const point = this.from ? pointer : this.pose;
    let best: { goal: Goal; distance: number } | null = null;
    for (const goal of this.goals) {
      const place = this.circleOf(goal.at);
      if (!place) continue;
      const [dx, dy] = [Math.abs(point.x - place.x), Math.abs(point.y - place.y)];
      const distance = Math.hypot(dx, dy);
      if (dx < frame.col * 0.6 && dy < frame.h * 0.62 && (!best || distance < best.distance))
        best = { goal, distance };
    }
    const wide = ({ at }: Goal): boolean =>
      at.on === 'table'
        ? pointer.y < frame.hand.y - 12
        : at.on === 'guard' &&
          Math.abs(point.x - frame.cx) < 1.75 * frame.col &&
          point.y < frame.cy + frame.back;
    return best?.goal ?? this.goals.find(wide) ?? null;
  }
}
