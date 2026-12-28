import { useSettings } from '../state/settings.ts';
import { TextField } from '../ui/TextField.tsx';
import { useName } from '../ui/useName.ts';

const LONGEST_NAME = 20;

/** The name other players see. */
export function PlayerName() {
  const { playerName, set } = useSettings();
  const name = useName(playerName, (typed) => set({ playerName: typed }));
  return <TextField label="Name" maxLength={LONGEST_NAME} autoComplete="nickname" {...name} />;
}
