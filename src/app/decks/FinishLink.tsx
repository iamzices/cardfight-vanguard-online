import { breaksRule, type Deck } from '../state/decks.ts';
import { ButtonLink, type ButtonLinkProps } from '../ui/Button.tsx';

/** The way to the builder, for a deck that cannot be played as it is. */
export const FinishLink = ({ deck, ...rest }: { deck: Deck } & Omit<ButtonLinkProps, 'to'>) => (
  <ButtonLink look="primary" {...rest} to={{ screen: 'build', id: deck.id }}>
    {breaksRule(deck) ? 'Fix' : 'Finish'}
  </ButtonLink>
);
