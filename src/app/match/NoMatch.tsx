import { MessagePage } from '../page/MessagePage.tsx';
import { usePlayable } from '../state/decks.ts';
import { playComputer } from '../state/match.ts';
import { usePlayer } from '../state/player.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';

/** Shown when the address asks for a match that is no longer there, such as one that was over before a reload. */
export function NoMatch() {
  const last = usePlayable(usePlayer((s) => s.lastDeck));
  return (
    <MessagePage
      title="Match"
      problem="No match running"
      actions={
        <>
          {last && (
            <Button look="primary" first onClick={() => playComputer(last)}>
              Play again
            </Button>
          )}
          <ButtonLink first={!last} to={{ screen: 'home' }}>
            Home
          </ButtonLink>
        </>
      }
    />
  );
}
