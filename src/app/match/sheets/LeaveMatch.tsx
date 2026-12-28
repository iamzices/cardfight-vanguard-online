import { useMatches } from '../../state/match.ts';
import { Button } from '../../ui/Button.tsx';
import { Dialog } from '../../ui/Dialog.tsx';

interface LeaveMatchProps {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}

/** Asks before a friend is left alone. A match in this browser needs no question, as long as it can be continued. */
export function LeaveMatch({ open, onStay, onLeave }: LeaveMatchProps) {
  const unsaved = useMatches((s) => s.running?.unsaved ?? false);
  return (
    <Dialog
      open={open}
      onClose={onStay}
      title="Leave the match?"
      actions={
        <>
          <Button onClick={onLeave}>Leave</Button>
          <Button look="primary" first onClick={onStay}>
            Keep playing
          </Button>
        </>
      }
    >
      <p>{unsaved ? 'You cannot come back to it.' : 'Your friend wins.'}</p>
    </Dialog>
  );
}
