import type { Board } from '../core/board.ts';
import { useMatchState, useThinking } from '../state/context.ts';
import type { Prompt } from '../state/prompt.ts';

/** More than this never happens at once. */
const LINES = 12;

/** Reads the match aloud for people who cannot see it: what happens, and then what is asked. */
export function Announcer({ board, prompt }: { board: Board | null; prompt: Prompt | null }) {
  const log = useMatchState((s) => s.log);
  const thinking = useThinking();
  return (
    <>
      <div className="visually-hidden" role="log">
        {log.slice(-LINES).map(({ id, text }) => (
          <p key={id}>{text}</p>
        ))}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {prompt?.live ? prompt.say : thinking && board && `${board.players[board.foe].name} is thinking.`}
      </p>
    </>
  );
}
