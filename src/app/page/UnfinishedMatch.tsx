import { continueMatch } from '../state/match.ts';
import { Button } from '../ui/Button.tsx';
import { Dialog } from '../ui/Dialog.tsx';

interface UnfinishedMatchProps {
  open: boolean;
  onClose: () => void;
  /** What would take its place. */
  instead: { label: string; run: () => void };
}

/** Asks before another match takes the place of the one that can still be continued. */
export function UnfinishedMatch({ open, onClose, instead }: UnfinishedMatchProps) {
  /** Closes the question and does something else. */
  const then = (act: () => void) => () => {
    onClose();
    act();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Continue your match?"
      actions={
        <>
          <Button onClick={then(instead.run)}>{instead.label}</Button>
          <Button look="primary" first onClick={then(() => continueMatch())}>
            Continue
          </Button>
        </>
      }
    >
      <p>If you start another one, it will be gone for good.</p>
    </Dialog>
  );
}
