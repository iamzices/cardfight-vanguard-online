/** Runs a room off the main thread, so that it never disturbs the animation. The page passes on who says what. */
import { Keeper, type SavedRoom } from './keeper.ts';
import type { Line } from './line.ts';

export type ToWorker =
  /** Always the first message: opens a new room, or one that this browser has kept. */
  | { t: 'open'; before: SavedRoom | null }
  /** Somebody is at the door. */
  | { t: 'line'; id: number }
  | { t: 'text'; id: number; text: string }
  | { t: 'end'; id: number };
export type FromWorker =
  | { t: 'text'; id: number; text: string }
  | { t: 'end'; id: number }
  /** What it takes to open the room again later. */
  | { t: 'changed'; room: SavedRoom };

/** The far end of an `OwnDoor`. Returns what to do with its messages. */
export function runRoom(post: (message: FromWorker) => void): (message: ToWorker) => void {
  const lines = new Map<number, Line>();
  let keeper: Keeper;
  return (message) => {
    if (message.t === 'open') {
      keeper = new Keeper((room) => post({ t: 'changed', room }), message.before ?? undefined);
      return;
    }
    const { id } = message;
    if (message.t === 'line') {
      const line: Line = {
        onText: () => {},
        onEnd: () => {},
        send: (text) => post({ t: 'text', id, text }),
        end: () => {
          if (lines.delete(id)) post({ t: 'end', id });
        },
      };
      lines.set(id, line);
      keeper.admit(line);
    } else if (message.t === 'text') lines.get(id)?.onText(message.text);
    else {
      const line = lines.get(id);
      lines.delete(id);
      line?.onEnd();
    }
  };
}

const receive = runRoom((message) => self.postMessage(message));
self.onmessage = ({ data }: MessageEvent<ToWorker>) => receive(data);
