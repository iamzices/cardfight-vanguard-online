import { Fragment } from 'react';

/** Where the next word begins in a name that is written as one: `PolyPhonicOverDrive` has four. */
export const SEAM = /(?<=\p{Ll}{2})(?=\p{Lu}\p{Ll}{2})/u;

/** A name in a narrow place. Written as one word, it is broken between the words it is made of. */
export function BrokenName({ name }: { name: string }) {
  return name.split(SEAM).map((word, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the words of a name stay in their order
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {word}
    </Fragment>
  ));
}
