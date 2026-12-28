import type { TriggerKind } from '#engine/types.ts';
import critical from './triggers/critical.svg?inline';
import draw from './triggers/draw.svg?inline';
import front from './triggers/front.svg?inline';
import heal from './triggers/heal.svg?inline';
import over from './triggers/over.svg?inline';

// Part of the program, like the card's back, so that a match looks the same when the connection is gone.
const BLOCKS: Record<TriggerKind, string> = { critical, draw, front, heal, over };

/** The stamped block in the corner of a trigger unit. As wide as its box; over triggers strike beyond it. */
export function TriggerBlock({ kind, className }: { kind: TriggerKind; className?: string }) {
  return <img src={BLOCKS[kind]} alt={`${kind} trigger`} className={className} draggable={false} />;
}
