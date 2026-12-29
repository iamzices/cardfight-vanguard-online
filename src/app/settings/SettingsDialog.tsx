import { type CSSProperties, useState } from 'react';
import { useOwnDecks } from '../state/decks.ts';
import { closeTo } from '../state/place.ts';
import { resetEverything } from '../state/reset.ts';
import { go } from '../state/router.ts';
import { SPEEDS, useSettings } from '../state/settings.ts';
import { Button } from '../ui/Button.tsx';
import { Choice } from '../ui/Choice.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { MuteIcon, SoundIcon, TrashIcon } from '../ui/icons.tsx';
import { times } from '../ui/numbers.ts';
import { Switch } from '../ui/Switch.tsx';
import { PlayerName } from './PlayerName.tsx';
import styles from './SettingsDialog.module.css';

/** Everything that can be adjusted, on top of whatever was open. */
export function SettingsDialog({ open }: { open: boolean }) {
  const { speed, sound, volume, autoPay, autoOrder, guardHelp, set } = useSettings();
  const [resetting, setResetting] = useState(false);
  const level = sound ? volume : 0;
  return (
    <Dialog open={open} onClose={() => closeTo({ screen: 'home' })} title="Settings">
      <PlayerName />
      <div className={styles.row}>
        <span>Match speed</span>
        <Choice
          label="Match speed"
          options={SPEEDS.map((value) => ({ value, label: times(value) }))}
          value={speed}
          onChange={(next) => set({ speed: next })}
        />
      </div>
      <div className={styles.row}>
        <Button
          className={styles.mute}
          icon={sound ? <SoundIcon /> : <MuteIcon />}
          aria-label={sound ? 'Mute' : 'Sound on'}
          onClick={() => set({ sound: !sound })}
        />
        <input
          type="range"
          className={styles.volume}
          style={{ '--level': level } as CSSProperties}
          aria-label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={level}
          onChange={({ target }) => {
            const to = Number(target.value);
            // All the way down it is muted, and as loud as before when the sound comes back.
            set(to > 0 ? { volume: to, sound: true } : { sound: false });
          }}
        />
      </div>
      <div className={styles.switches}>
        <Switch label="Pay costs automatically" checked={autoPay} onChange={(on) => set({ autoPay: on })} />
        <Switch
          label="Put abilities in order automatically"
          checked={autoOrder}
          onChange={(on) => set({ autoOrder: on })}
        />
        <Switch
          label="Guard help"
          hint="Suggested guards and trigger odds"
          checked={guardHelp}
          onChange={(on) => set({ guardHelp: on })}
        />
      </div>
      <div className={styles.last}>
        <Button icon={<TrashIcon />} onClick={() => setResetting(true)}>
          Delete decks and settings
        </Button>
        {/* In place of the settings, so that the browser's Back button never reopens them. */}
        <Button className={styles.about} onClick={() => go({ screen: 'about' }, { replace: true })}>
          About
        </Button>
      </div>
      <ConfirmReset open={resetting} onClose={() => setResetting(false)} />
    </Dialog>
  );
}

function ConfirmReset({ open, onClose }: { open: boolean; onClose: () => void }) {
  const decks = useOwnDecks((s) => s.decks.length);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Delete decks and settings?"
      actions={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button look="danger" onClick={resetEverything}>
            Delete
          </Button>
        </>
      }
    >
      <p>
        {decks > 0 && `${decks === 1 ? 'Your deck' : `Your ${decks} decks`} and `}
        {decks > 0 ? 'your settings' : 'Your settings'} will be gone for good.
      </p>
    </Dialog>
  );
}
