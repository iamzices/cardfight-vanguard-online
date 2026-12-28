import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { Button } from './Button.tsx';
import { classes } from './classes.ts';
import styles from './Dialog.module.css';
import { CloseIcon } from './icons.tsx';
import { Leaving } from './Leaving.tsx';
import { usePull } from './usePull.ts';

interface DialogProps {
  open: boolean;
  /** The player closed it: with the button, with Escape, by clicking beside it, or by pulling the sheet away. */
  onClose: () => void;
  title: string;
  /** Shown in place of the title, for example as a name plate. The title still names the dialog. */
  heading?: ReactNode;
  /** Left out by a question that needs no explanation. */
  children?: ReactNode;
  /** Buttons along the bottom. */
  actions?: ReactNode;
  wide?: boolean;
}

/** Milliseconds until it has left. No less than its styles take. */
const LEAVING = 220;

/**
 * A modal built on the platform's own dialog, which handles focus, Escape, the backdrop and the back gesture. On a
 * phone it is a sheet that comes up from the bottom edge, within reach of a thumb. It leaves the way it came, so it
 * should be closed by `open` and not just taken away.
 */
export function Dialog({ open, onClose, title, heading, children, actions, wide = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  /** Text that is being marked may be let go of outside, which is no click beside the dialog. */
  const pressedBeside = useRef(false);
  const pull = usePull(ref, onClose);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) {
      dialog.style.translate = '';
      dialog.showModal();
      top.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  // Only a dialog that is closed, not merely taken away, gives the focus back to where it came from.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={classes(styles.dialog, wide && styles.wide)}
      // Closing it from the outside, by `open`, is no decision of the player's. Neither is a dialog that is open again.
      onClose={(e) => open && e.target === ref.current && !ref.current.open && onClose()}
      onPointerDown={(e) => {
        pressedBeside.current = e.target === ref.current;
      }}
      onClick={(e) => e.target === ref.current && pressedBeside.current && onClose()}
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
      aria-label={title}
    >
      <Leaving ms={LEAVING}>
        {open && (
          <div className={styles.panel}>
            <header className={styles.header} {...pull}>
              <h2 ref={top} tabIndex={-1} className={styles.title}>
                {heading ?? title}
              </h2>
              <Button look="quiet" icon={<CloseIcon />} onClick={onClose} aria-label="Close" />
            </header>
            <div className={styles.content}>{children}</div>
            {actions && <div className={styles.actions}>{actions}</div>}
          </div>
        )}
      </Leaving>
    </dialog>
  );
}
