import type { Board } from '../core/board.ts';
import type { Layout } from '../core/layout.ts';
import { useMatchState, useUiState } from '../state/context.ts';
import { Arrow, between } from './Arrow.tsx';

/** The attack that is going on, or the one being prepared. */
export function Attacks({ layout, board }: { layout: Layout; board: Board }) {
  const battle = useMatchState((s) => s.view?.battle ?? null);
  const beat = useMatchState((s) => s.moment?.beat ?? null);
  const planned = useMatchState((s) => (s.decision?.kind === 'battle' ? s.draft : s.plan));
  const dragging = useUiState((s) => s.dragging !== null);
  const spent = beat?.t === 'outcome';
  // Once it has struck, nobody has to be told where. The attacker or its targets may also have left the field by then.
  const isOn = battle !== null && (spent || !['damage', 'close'].includes(battle.step));
  // The opponent's attacker rests a moment before the attack itself is announced.
  const isAnnounced = beat?.t !== 'pose' && battle !== null && board.isOnField(battle.attacker);
  const pairs =
    isOn && isAnnounced
      ? battle.targets.flatMap(({ uid }) => (board.isOnField(uid) ? [[battle.attacker, uid] as const] : []))
      : planned?.held != null && planned.target !== null && !dragging
        ? [[planned.held, planned.target] as const]
        : [];
  return pairs.map(([from, to]) => {
    const line = between(layout, from, to);
    return line && <Arrow key={`${from}-${to}`} line={line} tentative={!battle} spent={spent} />;
  });
}
