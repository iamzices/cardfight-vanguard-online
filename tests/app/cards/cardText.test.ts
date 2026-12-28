import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { cardPicture } from '#app/cards/art.ts';
import { CardText } from '#app/cards/CardText.tsx';
import { cardIn } from '#app/state/decks.ts';
import { cardNamed } from '#app/state/pool.ts';
import type { CardDef } from '#engine';

const RIDE = [
  'Future Magick Caster, Zerith',
  'Apprentice Magick Caster, Zerith',
  'Peerless Magick Caster, Zerith',
  'Great Magick Caster of the Crimson Moon, Zerith "Mirazh"',
].map((name) => cardNamed(name)!.id);
const deckOf = (...ride: string[]) => ({ name: '', nation: 'stoicheia' as const, ride, main: {} });
const seen = (card: CardDef): string => renderToStaticMarkup(createElement(CardText, { card }));

test('a card whose text the ride deck takes away says so, and looks as it was printed', () => {
  const alphard = cardNamed('Piercing Thunder Dragon, Alphard "Fantôme"')!;
  const lost = cardIn(deckOf(...RIDE), alphard);
  expect(seen(lost)).toBe('<div>The ride deck takes away the text and icons of this card.</div>');
  expect(cardPicture(lost, '100px')).toEqual(cardPicture(alphard, '100px'));
  expect(cardIn(deckOf(...RIDE.slice(1)), alphard)).toBe(alphard);
  expect(seen(alphard)).toContain('until end of turn');
});

test('a card without text says nothing', () => {
  const blank = { ...cardNamed('Blaster Blade')!, text: [] };
  expect(seen(blank)).toBe('');
});
