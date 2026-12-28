import { globSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const FOR_A_MOUSE = '@media (hover: hover)';

/** What applies on every screen: a style sheet without its blocks for a mouse. */
function everywhere(css: string): string {
  const start = css.indexOf(FOR_A_MOUSE);
  if (start < 0) return css;
  let end = css.indexOf('{', start) + 1;
  for (let depth = 1; depth > 0; end++) {
    if (end >= css.length) throw new Error(`Not closed: ${css.slice(start, start + 200)}`);
    depth += { '{': 1, '}': -1 }[css[end]!] ?? 0;
  }
  return css.slice(0, start) + everywhere(css.slice(end));
}

describe('styles', () => {
  test('light nothing up under a finger, which would leave it on', () => {
    const lit = globSync('src/app/**/*.css').filter((file) =>
      everywhere(readFileSync(file, 'utf8'))
        .replaceAll(/:not\([^)]*\)/g, '')
        .includes(':hover'),
    );
    expect(lit).toEqual([]);
  });
});
