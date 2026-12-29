import { MessagePage } from '../page/MessagePage.tsx';
import { breaksRule, type Deck, problemsOf } from '../state/decks.ts';
import { ButtonLink } from '../ui/Button.tsx';
import { FinishLink } from './FinishLink.tsx';

/** Instead of starting with a deck that is unknown or cannot be played as it is. */
export function MissingDeck({ deck }: { deck?: Deck }) {
  if (deck)
    return (
      <MessagePage
        title="Deck"
        tab={deck.name}
        problem={`${deck.name} ${breaksRule(deck) ? 'breaks a rule' : 'is not finished'}`}
        actions={
          <>
            <FinishLink deck={deck} first />
            <ButtonLink to={{ screen: 'play' }}>Other decks</ButtonLink>
          </>
        }
      >
        <ul>
          {problemsOf(deck, false).map(({ message }) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </MessagePage>
    );
  return (
    <MessagePage
      title="Deck"
      problem="This deck is not here"
      actions={
        <ButtonLink look="primary" first to={{ screen: 'decks' }}>
          Decks
        </ButtonLink>
      }
    >
      <p>It is saved on the device it was built on. Copy its link there to open it here.</p>
    </MessagePage>
  );
}
