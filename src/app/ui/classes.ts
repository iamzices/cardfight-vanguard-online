/** Joins class names. One that does not apply, or has no styles in its sheet, leaves nothing behind. */
export const classes = (...names: (string | false | undefined)[]): string => names.filter(Boolean).join(' ');
