import type { CardDef } from '#engine/types.ts';
import { RulesText, type RulesTextProps } from './RulesText.tsx';

interface CardTextProps extends Omit<RulesTextProps, 'text'> {
  card: CardDef;
  className?: string;
}

/** Everything a card says, or what has become of it. Nothing for a card without text. */
export function CardText({ card, className, ...look }: CardTextProps) {
  if (!card.printed && !card.text.length) return null;
  return (
    <div className={className}>
      {card.printed ? (
        'The ride deck takes away the text and icons of this card.'
      ) : (
        <RulesText text={card.text} {...look} />
      )}
    </div>
  );
}
