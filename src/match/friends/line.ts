/**
 * What the two ends of a match between friends talk through. Text goes in at one end and comes out at the other,
 * complete and in order, for as long as the line lasts.
 */
export interface Line {
  /** Whoever gets a line sets these two at once, before anything can arrive. */
  onText: (text: string) => void;
  /** The other end has gone, or the network. Not called for whoever ends the line. */
  onEnd: () => void;
  send(text: string): void;
  /** What was sent before still arrives. */
  end(): void;
}

/** Both ends of a line that never leaves the page. */
export function shortLine(): [Line, Line] {
  const endOpposite = (other: () => Line): Line => ({
    onText: () => {},
    onEnd: () => {},
    send: (text) => other().onText(text),
    end: () => other().onEnd(),
  });
  const here: Line = endOpposite(() => there);
  const there: Line = endOpposite(() => here);
  return [here, there];
}
