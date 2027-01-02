import type { CardDef } from '#engine/types.ts';
import { RulesText, type RulesTextProps } from './RulesText.tsx';

interface CardTextProps extends Omit<RulesTextProps, 'text'> {
  card: CardDef;
  className?: string;
}

/** What a crest makes of a card, which has other values and icons in the picture. */
const change = ({ grade, power, critical }: CardDef): string =>
  `The crest makes this card a grade ${grade}/[Power] ${power}/[Critical] ${critical} unit with "Twin Drive", "Persona Ride", and all of the following.`;

/** Everything a card says, or what has become of it. Nothing for a card without text. */
export function CardText({ card, className, ...look }: CardTextProps) {
  const { printed, text } = card;
  if (!printed && !text.length) return null;
  return (
    <div className={className}>
      {text.length ? (
        <RulesText text={printed ? [change(card), ...text] : text} {...look} />
      ) : (
        'The ride deck takes away the text and icons of this card.'
      )}
    </div>
  );
}
