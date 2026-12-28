/** Every printed text has to come out as words and symbols, without any of the catalogue's brackets left over. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { RulesText } from '#app/cards/RulesText.tsx';
import { cardNamed, FACES } from '#cards/pool.ts';
import { QUOTED_ABILITY } from '#engine/text.ts';

/** What can be seen: without the words that only screen readers get to hear in place of a symbol. */
const seen = (text: string[]): string =>
  renderToStaticMarkup(createElement(RulesText, { text }))
    .replace(/<(title|span class="visually-hidden")>.*?<\/(title|span)>/g, '')
    .replace(/<[^>]+>/g, '');

const CODE =
  /\[(?:AUTO|ACT|CONT|COST|Stand|Rest|Power|Shield|Critical|Draw|Front|Heal|Over|1\/turn)\]|(?:Counter|Soul|Energy)-(?:Blast|Charge)/g;

test('no card shows a code where the print has a symbol', () => {
  const left = FACES.flatMap(({ id, name, text }) =>
    [...seen(text).matchAll(CODE)].map(([code]) => `${id} ${name}: ${code}`),
  );
  expect(left).toEqual([]);
});

test('brackets come in pairs on every card', () => {
  const uneven = FACES.filter(({ text }) => {
    const words = seen(text);
    return words.split('[').length !== words.split(']').length;
  }).map(({ id, name }) => `${id} ${name}`);
  expect(uneven).toEqual([]);
});

test('an ability that is quoted ends where it ends, even if it quotes a name itself', () => {
  const abilities = FACES.flatMap(({ text }) => text.flatMap((entry) => entry.match(QUOTED_ABILITY) ?? []));
  expect(abilities.length).toBeGreaterThan(60);
  for (const ability of abilities) {
    for (const [open, close] of ['[]', '()'])
      expect(ability.split(open!).length).toBe(ability.split(close!).length);
    expect(ability.split('"').length % 2, ability).toBe(1);
  }
});

test('Bastion Accord hands out an ability with a cost that names a card', () => {
  expect(seen(cardNamed('Sword of the Nation, Bastion Accord')!.text)).toContain(
    'discard a card with “Bastion” in its card name from hand], and until end of that battle, this unit performs drive checks.”',
  );
});
