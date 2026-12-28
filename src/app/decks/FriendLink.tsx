import type { Deck } from '../state/decks.ts';
import { usePlayer } from '../state/player.ts';
import { ButtonLink } from '../ui/Button.tsx';

/** The way to a match with a friend, with this deck. */
export const FriendLink = ({ deck, size }: { deck: Deck; size?: 'l' }) => (
  <ButtonLink
    size={size}
    to={{ screen: 'friend' }}
    onClick={() => usePlayer.getState().set({ friendDeck: deck.id })}
  >
    Play VS Friend
  </ButtonLink>
);
