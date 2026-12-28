/** The code of a room, which one friend sends or reads out to the other. */

/** Easy to read out and to type: without 0 and O, 1 and I and L, or U, which looks like V. */
export const CODE_LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 6;

/** Tidies up a code somebody typed or pasted. `null` if it cannot be one. */
export function readCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_LETTERS.includes(c)) ? code : null;
}

/** A code that nobody else is likely to have at the same time. */
export const newCode = (): string =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(CODE_LENGTH)),
    (n) => CODE_LETTERS[n % CODE_LETTERS.length],
  ).join('');
