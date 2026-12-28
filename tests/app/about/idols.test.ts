import { expect, test } from 'vitest';
import { IDOLS } from '#app/about/idols.ts';
import { findCard } from '#cards/pool.ts';

test('every card of the About page is an idol with animal ears', () => {
  for (const id of IDOLS)
    expect(findCard(id), id).toMatchObject({ nation: 'lyrical-monasterio', race: 'Warbeast' });
});
