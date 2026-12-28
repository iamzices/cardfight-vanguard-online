import { useMemo } from 'react';
import { MessagePage } from '../page/MessagePage.tsx';
import { confirmSaved, isPlayable, keepDeck, type OwnDeck } from '../state/decks.ts';
import { reload } from '../state/match.ts';
import { go, href } from '../state/router.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { DeckView } from './DeckView.tsx';
import { readDeckCode } from './deckCode.ts';

/** A deck that arrived as a link or a code. Nothing is saved until the player says so. */
export function ImportScreen({ code }: { code: string }) {
  const read = useMemo(() => readDeckCode(href({ screen: 'import', code })), [code]);
  if (!read.ok)
    return read.problem === 'newer' ? (
      <MessagePage
        title="Shared deck"
        problem="The game was updated"
        actions={
          <Button look="primary" first onClick={reload}>
            Reload
          </Button>
        }
      />
    ) : (
      <MessagePage
        title="Shared deck"
        problem="This link is not complete"
        actions={
          <ButtonLink look="primary" first to={{ screen: 'decks' }}>
            Decks
          </ButtonLink>
        }
      />
    );

  const deck: OwnDeck = { ...read.deck, id: 'shared' };
  const keep = (): void => {
    const { id } = keepDeck(deck);
    confirmSaved('Saved');
    go({ screen: 'deck', id }, { replace: true });
  };
  return (
    <DeckView
      deck={deck}
      title="Shared deck"
      {...(read.missing > 0 && {
        note: `${read.missing === 1 ? 'One of its cards is not in the game and was' : `${read.missing} of its cards are not in the game and were`} left out.`,
      })}
      actions={
        <>
          <Button look="primary" first onClick={keep}>
            Save
          </Button>
          {isPlayable(deck) && (
            <Button onClick={() => go({ screen: 'versus', id: keepDeck(deck).id })}>Play</Button>
          )}
        </>
      }
    />
  );
}
