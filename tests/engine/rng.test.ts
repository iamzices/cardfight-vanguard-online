import { expect, test } from 'vitest';
import { nextFloat, nextInt, type RngState, seedRng, shuffle } from '#engine/rng.ts';

test('it really is ChaCha with 8 rounds', () => {
  // Key and nonce of zeros, first block (draft-strombergson-chacha-test-vectors-01, TC1, 128 bits).
  const published =
    'e28a5fa4a67f8c5defed3e6fb7303486aa8427d31419a729572d777953491120' +
    'b64ab8e72b8deb85cd6aea7cb6089a101824beeb08814a428aab1fa2c816081b';
  const state: RngState = [0, 0, 0, 0];
  const bytes = Buffer.alloc(64);
  for (let i = 0; i < 16; i++) bytes.writeUInt32LE(nextFloat(state) * 2 ** 32, i * 4);
  expect(bytes.toString('hex')).toBe(published);
  expect(state).toEqual([0, 0, 0, 16]);
});

test('a state that has been written down goes on in the same way', () => {
  const state = seedRng('anything');
  for (let i = 0; i < 100; i++) nextFloat(state);
  const copy = JSON.parse(JSON.stringify(state)) as RngState;
  // Another match in between does not matter.
  nextFloat(seedRng('something else'));
  expect(Array.from({ length: 50 }, () => nextFloat(copy))).toEqual(
    Array.from({ length: 50 }, () => nextFloat(state)),
  );
});

test('every card is equally likely to end up anywhere', () => {
  const state = seedRng('fair');
  const counts = Array.from({ length: 8 }, () => Array<number>(8).fill(0));
  for (let i = 0; i < 8000; i++)
    shuffle(state, [0, 1, 2, 3, 4, 5, 6, 7]).forEach((card, place) => {
      counts[card]![place]! += 1;
    });
  for (const n of counts.flat()) expect(Math.abs(n - 1000)).toBeLessThan(150);
  for (let i = 0; i < 1000; i++) expect(nextInt(state, 6)).toBeLessThan(6);
});
