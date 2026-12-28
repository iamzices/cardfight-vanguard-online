import { MissingDeck } from '../decks/MissingDeck.tsx';
import { useDeck } from '../state/decks.ts';
import { Builder } from './Builder.tsx';
import { useDeckEditor } from './useDeckEditor.ts';

/** The builder for a deck, ready-made or the player's own. */
export function BuilderScreen({ id }: { id: string }) {
  const deck = useDeck(id);
  const editor = useDeckEditor(id);
  return deck ? <Builder key={editor.id} deck={deck} editor={editor} /> : <MissingDeck />;
}
