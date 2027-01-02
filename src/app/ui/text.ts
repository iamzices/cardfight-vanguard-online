/** What is done to words, the same everywhere. */

/**
 * As people type it: lower case, without accents or punctuation. `Can't Quit Sake` becomes `cant quit sake`, `PR♥ISM`
 * becomes `prism`, `Sœur` becomes `soeur`, and `13,000` becomes `13000`.
 */
export const plain = (text: string): string =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replace(/[\p{M}'’♥]|(?<=\d),(?=\d{3})/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Takes the place of a sign in front of a letter, such as the ∀ in `FL∀MMe`. */
const ANY = 'ℵ';
/** The words of a name, with its signs as gaps and as any letter. Before a capital that begins a word, they only adorn it. */
export const wordsOf = (name: string): string[] => {
  const signed = name.replace(/(?!\p{Script=Latin})[\p{L}\p{S}](?=\p{Ll}|(?<=\p{L}.)\p{Lu})/gu, ANY);
  return [...new Set(`${plain(name)} ${plain(signed)}`.split(' '))];
};
/** Whether a word of a name begins with what was typed. */
export const begins = (word: string, typed: string): boolean =>
  [...typed].every((letter, i) => word[i] === letter || word[i] === ANY);

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
