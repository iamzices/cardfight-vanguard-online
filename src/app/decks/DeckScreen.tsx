import { useState } from 'react';
import { copyDeck, findDeck, isOwn, isPlayable, type OwnDeck, useOwnDecks } from '../state/decks.ts';
import { go } from '../state/router.ts';
import { toast } from '../state/toasts.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { CopyIcon, PencilIcon, TrashIcon } from '../ui/icons.tsx';
import { DeckView } from './DeckView.tsx';
import { FinishLink } from './FinishLink.tsx';
import { MissingDeck } from './MissingDeck.tsx';
import { ShareDeck } from './ShareDeck.tsx';

/** One deck, ready-made or the player's own. It stays in view as it was while the page closes after deleting it. */
export function DeckScreen({ id }: { id: string }) {
  const [deck] = useState(() => findDeck(id));
  if (!deck) return <MissingDeck />;
  const playable = isPlayable(deck);

  const copy = (): void => {
    const made = copyDeck(deck);
    go({ screen: 'build', id: made.id });
  };
  const remove = (own: OwnDeck): void => {
    useOwnDecks.getState().remove(own.id);
    go({ screen: 'decks' }, { replace: true });
    toast(`${own.name} deleted`, { label: 'Undo', run: () => useOwnDecks.getState().save(own) });
  };

  return (
    <DeckView
      deck={deck}
      title="Deck"
      actions={
        <>
          {playable ? (
            <ButtonLink look="primary" first to={{ screen: 'versus', id }}>
              Play
            </ButtonLink>
          ) : (
            <FinishLink deck={deck} first />
          )}
          {isOwn(deck) ? (
            <>
              {playable && (
                <ButtonLink icon={<PencilIcon />} to={{ screen: 'build', id }}>
                  Edit
                </ButtonLink>
              )}
              <ShareDeck deck={deck} />
              <Button icon={<CopyIcon />} onClick={copy}>
                Duplicate
              </Button>
              <Button icon={<TrashIcon />} onClick={() => remove(deck)}>
                Delete
              </Button>
            </>
          ) : (
            <>
              <ButtonLink icon={<PencilIcon />} to={{ screen: 'build', id }}>
                Edit
              </ButtonLink>
              <ShareDeck deck={deck} />
            </>
          )}
        </>
      }
    />
  );
}
