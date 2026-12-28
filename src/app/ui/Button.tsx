import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { href, type Route } from '../state/router.ts';
import styles from './Button.module.css';
import { classes } from './classes.ts';
import { useFirst } from './focus.ts';

interface Look {
  /**
   * `primary` in the nation's colour, once per screen; `plain` for everything else; `danger` for what cannot be
   * undone; `quiet` without a plate, inside panels.
   */
  look?: 'primary' | 'plain' | 'danger' | 'quiet';
  size?: 's' | 'm' | 'l';
  /** Without `children` the button is square, and needs an `aria-label`. */
  icon?: ReactNode;
  /** Has the focus from the start, as in `useFirst`. */
  first?: boolean;
}
/** With `aria-pressed` it is a switch, and gold while it is on. With `data-on` it is gold without being a switch. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Look {}

const plate = ({ look = 'plain', size = 'm' }: Look, iconOnly: boolean, extra: string | undefined): string =>
  classes(styles.button, styles[look], styles[size], iconOnly && styles.square, extra);

/** Something to press, as a plate of steel. `ButtonLink` looks the same and leads to another page. */
export function Button({
  look,
  size,
  icon,
  first = false,
  children,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const ref = useFirst<HTMLButtonElement>(first);
  return (
    <button ref={ref} type={type} className={plate({ look, size }, !children, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export interface ButtonLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>, Look {
  /** A screen, or a whole address outside of the site. */
  to: Route | string;
}

/** Looks like a button but goes somewhere else, so it can be opened in a new tab or shared. */
export function ButtonLink({
  to,
  look,
  size,
  icon,
  first = false,
  children,
  className,
  ...rest
}: ButtonLinkProps) {
  const ref = useFirst<HTMLAnchorElement>(first);
  return (
    <a
      ref={ref}
      href={typeof to === 'string' ? to : href(to)}
      className={plate({ look, size }, !children, className)}
      {...rest}
    >
      {icon}
      {children}
    </a>
  );
}
