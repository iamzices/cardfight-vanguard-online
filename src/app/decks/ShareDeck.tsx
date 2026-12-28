import type { DeckList } from '#engine/deck.ts';
import { linkTo } from '../state/router.ts';
import type { ButtonProps } from '../ui/Button.tsx';
import { ShareLink } from '../ui/ShareLink.tsx';
import { writeDeckCode } from './deckCode.ts';

interface ShareDeckProps extends Pick<ButtonProps, 'look'> {
  deck: DeckList;
  brief?: boolean;
}

/** A deck as a link, which holds the whole list, so nothing has to be stored anywhere. */
export const ShareDeck = ({ deck, ...rest }: ShareDeckProps) => (
  <ShareLink title={deck.name} url={linkTo({ screen: 'import', code: writeDeckCode(deck) })} {...rest} />
);
