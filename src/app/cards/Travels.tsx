import { type ReactNode, ViewTransition } from 'react';

interface TravelsProps {
  /** The id of the deck this is the picture of. Only one picture of a deck on a page may travel. */
  deck: string;
  children: ReactNode;
}

/** The picture of a deck, which moves to its new place when the next page shows the same deck. */
export function Travels({ deck, children }: TravelsProps) {
  return (
    <ViewTransition name={`deck-${deck}`} default="none" share="travels">
      {children}
    </ViewTransition>
  );
}
