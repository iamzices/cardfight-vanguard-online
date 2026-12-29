import { Button } from '../../ui/Button.tsx';
import { IdeaIcon } from '../../ui/icons.tsx';
import { isBearable, suggestGuards } from '../core/guard.ts';
import { ADVISED, guardTarget } from '../modes/battle.ts';
import type { Q } from '../modes/types.ts';
import { useGuardHelp, useShownMatch } from '../state/context.ts';

const key = (cards: number[]): string => cards.toSorted((a, b) => a - b).join();

/**
 * What a sensible player would do: let the attack through as long as it costs little, or else the cheapest guard. Every
 * further press offers a safer one, and then starts again.
 */
export function SuggestButton({ q, live }: { q: Q<'guard'>; live: boolean }) {
  const match = useShownMatch();
  const helped = useGuardHelp();
  const { d, draft, board } = q;
  if (!helped || draft.held !== null) return null;
  const target = guardTarget(q);
  const ideas = suggestGuards(d, board, target);
  const waits = !draft.cards.length && draft.aim !== ADVISED && isBearable(board, target);
  const now = ideas.findIndex((idea) => key(idea.cards) === key(draft.cards));
  const next = ideas[(now + 1) % ideas.length];
  if (!next || (now >= 0 && ideas.length === 1)) return null;
  return (
    <Button
      icon={<IdeaIcon />}
      disabled={!live}
      aria-label="Suggest what to do"
      onClick={() =>
        match.move({
          draft: waits ? { aim: ADVISED } : { cards: next.cards, held: null, aim: null },
        })
      }
    >
      Suggest
    </Button>
  );
}
