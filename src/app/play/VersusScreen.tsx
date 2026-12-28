import { useState } from 'react';
import { LEVELS, type Level } from '#ai/level.ts';
import { CardBack } from '../cards/CardFace.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { DeckPicker } from '../decks/DeckPicker.tsx';
import { FriendLink } from '../decks/FriendLink.tsx';
import { MissingDeck } from '../decks/MissingDeck.tsx';
import { UnfinishedMatch } from '../page/UnfinishedMatch.tsx';
import { useDeck, usePlayable } from '../state/decks.ts';
import { canContinue, playComputer, useMatches } from '../state/match.ts';
import { usePlayer } from '../state/player.ts';
import { go } from '../state/router.ts';
import { TURN_ORDERS, type TurnOrder, useSettings } from '../state/settings.ts';
import { Button } from '../ui/Button.tsx';
import { Choice } from '../ui/Choice.tsx';
import { Duel, Seat } from './Duel.tsx';
import styles from './VersusScreen.module.css';

const LEVEL_NAMES: Record<Level, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const TURN_ORDER_NAMES: Record<TurnOrder, string> = { random: 'Random', first: 'First', second: 'Second' };

/** Choosing the computer opponent: how well it plays, with which deck, and who goes first. */
export function VersusScreen({ id }: { id: string }) {
  const chosen = useDeck(id);
  const deck = usePlayable(id);
  const { level, turnOrder, set } = useSettings();
  const player = usePlayer();
  const opponent = usePlayable(player.opponentDeck);
  const unfinished = useMatches(canContinue);
  const [choosing, setChoosing] = useState<'mine' | 'theirs' | null>(null);
  const [asking, setAsking] = useState(false);
  if (!deck) return <MissingDeck deck={chosen} />;

  return (
    <Duel
      nation={deck.nation}
      title="VS Computer"
      back={{ screen: 'play', nation: deck.nation }}
      far={
        <Seat
          side="far"
          who="Computer"
          nation={opponent?.nation ?? null}
          name={opponent?.name ?? 'Random deck'}
          card={opponent ? <DeckCover deck={opponent} /> : <CardBack />}
          onChange={() => setChoosing('theirs')}
        />
      }
      near={
        <Seat
          side="near"
          who="You"
          nation={deck.nation}
          name={deck.name}
          card={<DeckCover deck={deck} travels />}
          onChange={() => setChoosing('mine')}
        />
      }
    >
      <Choice
        label="Level"
        value={level}
        onChange={(next) => set({ level: next })}
        options={LEVELS.map((value) => ({ value, label: LEVEL_NAMES[value] }))}
      />
      <Choice
        label="Turn order"
        value={turnOrder}
        onChange={(next) => set({ turnOrder: next })}
        options={TURN_ORDERS.map((value) => ({ value, label: TURN_ORDER_NAMES[value] }))}
      />
      <div className={styles.actions}>
        <Button
          look="primary"
          size="l"
          first
          onClick={() => (unfinished ? setAsking(true) : playComputer(deck))}
        >
          Start
        </Button>
        <FriendLink deck={deck} />
      </div>
      <UnfinishedMatch
        open={asking}
        onClose={() => setAsking(false)}
        instead={{ label: 'New match', run: () => playComputer(deck) }}
      />
      <DeckPicker
        open={choosing === 'mine'}
        title="Your deck"
        value={deck.id}
        onPick={(picked) => picked && go({ screen: 'versus', id: picked }, { replace: true })}
        onClose={() => setChoosing(null)}
      />
      <DeckPicker
        open={choosing === 'theirs'}
        title="Opponent’s deck"
        value={opponent?.id ?? null}
        onPick={(picked) => player.set({ opponentDeck: picked })}
        onClose={() => setChoosing(null)}
        random
      />
    </Duel>
  );
}
