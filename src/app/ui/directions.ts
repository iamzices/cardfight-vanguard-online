/** Where an arrow key leads: from one thing to whatever is nearest in that direction. */

type Direction = readonly [dx: number, dy: number];
export const DIRECTIONS: Record<string, Direction> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export type Middle = [x: number, y: number];
export function middleOf(stop: Element): Middle {
  const box = stop.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}

/** The nearest one in this direction. What lies to the side of it counts as further away than it is. */
export function nearestTowards(
  [dx, dy]: Direction,
  from: Element,
  stops: readonly HTMLElement[],
): HTMLElement | undefined {
  const [x, y] = middleOf(from);
  let best: { stop: HTMLElement; cost: number } | undefined;
  for (const stop of stops) {
    const [a, b] = middleOf(stop);
    const along = (a - x) * dx + (b - y) * dy;
    const across = Math.abs((a - x) * dy) + Math.abs((b - y) * dx);
    const cost = along + across * 2.2;
    if (stop !== from && along > 4 && (!best || cost < best.cost)) best = { stop, cost };
  }
  return best?.stop;
}
