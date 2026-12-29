import { useState } from 'react';
import { Glossary } from '../../cards/Glossary.tsx';
import { RuleList } from '../../settings/RoomRules.tsx';
import { isAtStake, useMatches } from '../../state/match.ts';
import { go } from '../../state/router.ts';
import { Button } from '../../ui/Button.tsx';
import { classes } from '../../ui/classes.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { BookIcon, MenuIcon, UndoIcon } from '../../ui/icons.tsx';
import type { Frame } from '../core/frame.ts';
import { useMatchClient, useMatchState, useShownMatch, useUi, useUiState } from '../state/context.ts';
import { canUndo } from '../state/shownMatch.ts';
import { LeaveMatch } from './LeaveMatch.tsx';
import styles from './Menu.module.css';

/** Undo, log and menu, in the corner nothing else needs. */
export function Menu({ frame, onLeave }: { frame: Frame; onLeave: () => void }) {
  const match = useShownMatch();
  const { mode, rules, undo } = useMatchClient();
  const ui = useUi();
  const panel = useUiState((s) => s.panel);
  const over = useMatchState((s) => s.view?.winner !== null);
  const undoable = useMatchState(canUndo);
  const atStake = useMatches(isAtStake);
  const [asking, setAsking] = useState<'concede' | 'leave' | null>(null);
  // A phone's bar has no room for more than one button.
  const slim = frame.portrait;
  const close = (): void => ui.setState({ panel: null });
  const stay = (): void => setAsking(null);
  /** Closes the menu and does something else. */
  const then = (act: () => void) => () => {
    close();
    act();
  };
  return (
    <>
      <nav className={classes(styles.corner, slim && styles.small)} data-panel aria-label="Match">
        {!slim && undo && (
          <Button
            size="s"
            icon={<UndoIcon />}
            aria-label="Undo"
            aria-keyshortcuts="Control+Z Meta+Z"
            disabled={!undoable}
            onClick={() => match.undo()}
          />
        )}
        {!slim && (
          <Button
            size="s"
            icon={<BookIcon />}
            aria-label="Log"
            aria-keyshortcuts="L"
            aria-pressed={panel === 'log'}
            onClick={() => ui.setState({ panel: panel === 'log' ? null : 'log' })}
          />
        )}
        <Button
          size="s"
          look={slim ? 'quiet' : 'plain'}
          icon={<MenuIcon />}
          aria-label="Menu"
          aria-keyshortcuts="Escape"
          onClick={() => ui.setState({ panel: 'menu' })}
        />
      </nav>
      <Dialog open={panel === 'menu'} onClose={close} title="Menu">
        {rules && <RuleList rules={rules} />}
        <div className={styles.items} data-arrows>
          {slim && undo && (
            <Button disabled={!undoable} onClick={then(() => match.undo())}>
              Undo
            </Button>
          )}
          <Button onClick={() => ui.setState({ panel: 'glossary' })}>Glossary</Button>
          {slim && <Button onClick={() => ui.setState({ panel: 'log' })}>Log</Button>}
          <Button onClick={then(() => go({ screen: 'settings' }))}>Settings</Button>
          {/* The tutorial is there to be learned from, not to be lost. */}
          {!over && mode !== 'lesson' && <Button onClick={then(() => setAsking('concede'))}>Concede</Button>}
          <Button onClick={then(() => (over || !atStake ? onLeave() : setAsking('leave')))}>Leave</Button>
        </div>
      </Dialog>
      <Dialog open={panel === 'glossary'} onClose={close} title="Glossary" wide>
        <Glossary />
      </Dialog>
      <LeaveMatch open={asking === 'leave'} onStay={stay} onLeave={onLeave} />
      <Dialog
        open={asking === 'concede'}
        onClose={stay}
        title="Concede?"
        actions={
          <>
            <Button onClick={stay}>Cancel</Button>
            <Button
              look="danger"
              onClick={() => {
                stay();
                match.concede();
              }}
            >
              Concede
            </Button>
          </>
        }
      />
    </>
  );
}
