import { type FormEvent, useState } from 'react';
import { CODE_LENGTH, readCode } from '#match/friends/code.ts';
import type { RoomState } from '#match/friends/room.ts';
import { CardBack } from '../cards/CardFace.tsx';
import { DeckCover } from '../cards/DeckCover.tsx';
import { DeckPicker } from '../decks/DeckPicker.tsx';
import { NAME } from '../name.ts';
import { Notice } from '../page/Notice.tsx';
import { PlayerName } from '../settings/PlayerName.tsx';
import { type Deck, useFavourite, usePlayable } from '../state/decks.ts';
import { reload } from '../state/match.ts';
import { usePlayer } from '../state/player.ts';
import { PORTABLE } from '../state/portable.ts';
import { invite, join, leaveRoom, resume, useRoom } from '../state/room.ts';
import { go, linkTo } from '../state/router.ts';
import { Button, ButtonLink } from '../ui/Button.tsx';
import { CopyButton } from '../ui/CopyButton.tsx';
import { ShareLink } from '../ui/ShareLink.tsx';
import { TextField } from '../ui/TextField.tsx';
import { Duel, Seat } from './Duel.tsx';
import styles from './FriendScreen.module.css';

/** What counts of whatever was typed or pasted, which may well be the whole link. */
const typedCode = (text: string): string =>
  (text.split('join?code=').at(-1) ?? '')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, CODE_LENGTH);

/** Playing a friend: opening a room and sending its link or code, or joining with the code they sent. */
export function FriendScreen({ code }: { code?: string }) {
  const favourite = useFavourite();
  const chosen = usePlayable(usePlayer((s) => s.friendDeck));
  const { state, deck: brought } = useRoom();
  const [choosing, setChoosing] = useState(false);
  // Whoever keeps a room open may still follow a link to another one.
  const room = state?.t === 'waiting' && code && code !== state.code ? null : state;
  const busy = room !== null && room.t !== 'failed';
  const deck = (busy && brought) || chosen || favourite;
  return (
    <Duel
      nation={deck.nation}
      title={code ? 'Join room' : 'VS Friend'}
      back={{ screen: 'home' }}
      far={<Seat side="far" who="Friend" nation={null} name={busy ? 'Waiting…' : '?'} card={<CardBack />} />}
      near={
        <Seat
          side="near"
          who="You"
          nation={deck.nation}
          name={deck.name}
          card={<DeckCover deck={deck} travels />}
          onChange={() => setChoosing(true)}
          settled={busy}
        />
      }
    >
      {room?.t === 'failed' ? (
        <Failed state={room} deck={deck} code={code} />
      ) : room?.t === 'waiting' ? (
        <Waiting code={room.code} />
      ) : code ? (
        <Join code={code} deck={deck} busy={busy} />
      ) : (
        <Start deck={deck} busy={busy} />
      )}
      <DeckPicker
        open={choosing}
        title="Your deck"
        value={deck.id}
        onPick={(picked) => picked && usePlayer.getState().set({ friendDeck: picked })}
        onClose={() => setChoosing(false)}
      />
    </Duel>
  );
}

function Start({ deck, busy }: { deck: Deck; busy: boolean }) {
  const [typed, setTyped] = useState('');
  const code = readCode(typed);
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (code) go({ screen: 'join', code });
  };
  return (
    <>
      <PlayerName />
      <Button look="primary" size="l" first onClick={() => invite(deck)} disabled={busy}>
        {busy ? 'Connecting' : 'Create room'}
      </Button>
      <form className={styles.join} onSubmit={submit}>
        <TextField
          label="Room code"
          value={typed}
          onChange={(text) => setTyped(typedCode(text))}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <Button type="submit" disabled={!code}>
          Join
        </Button>
      </form>
    </>
  );
}

function Join({ code, deck, busy }: { code: string; deck: Deck; busy: boolean }) {
  return (
    <>
      <RoomCode code={code} />
      <PlayerName />
      <Button look="primary" size="l" first onClick={() => join(code, deck)} disabled={busy}>
        {busy ? 'Connecting' : 'Join'}
      </Button>
    </>
  );
}

/** Large enough to be read out over the phone. Screen readers spell it. */
function RoomCode({ code }: { code: string }) {
  return (
    <p className={styles.room}>
      <span aria-hidden="true">Room code</span>
      <span className={`${styles.code} num`} aria-hidden="true">
        {code}
      </span>
      <span className="visually-hidden">Room code {[...code].join(' ')}</span>
    </p>
  );
}

function Waiting({ code }: { code: string }) {
  return (
    <>
      <RoomCode code={code} />
      <div className={styles.share}>
        {PORTABLE ? (
          // A link would need the website.
          <CopyButton text={code} look="primary" size="l" first>
            Copy code
          </CopyButton>
        ) : (
          <ShareLink title={NAME} url={linkTo({ screen: 'join', code })} look="primary" size="l" first />
        )}
        <Button look="quiet" onClick={leaveRoom}>
          Close room
        </Button>
      </div>
      <p className="visually-hidden" role="status">
        Waiting for your friend
      </p>
    </>
  );
}

type Failure = Extract<RoomState, { t: 'failed' }>;
const TITLES: Record<Failure['reason'], string> = {
  notFound: 'Room not found',
  offline: 'No connection',
  full: 'Room full',
  illegal: 'Deck not allowed',
  outdated: 'The game was updated',
  broken: 'The room was interrupted',
};

function Failed({ state, deck, code }: { state: Failure; deck: Deck; code: string | undefined }) {
  const { reason, message } = state;
  // A seat from before comes first: a new room would cost it.
  const tryAgain = (): void => {
    if (code) join(code, deck);
    else if (!resume()) invite(deck);
  };
  const startOver = (): void => {
    leaveRoom();
    go({ screen: 'friend' }, { replace: true });
  };
  // It may be the friend's own seat that seems to be taken, for a few seconds after their browser has crashed.
  const isOther = reason === 'notFound' || reason === 'full';
  return (
    <Notice
      title={TITLES[reason]}
      actions={
        <>
          {reason === 'outdated' || reason === 'broken' ? (
            <Button look="primary" first onClick={reload}>
              Reload
            </Button>
          ) : (
            <Button look="primary" first onClick={tryAgain}>
              Try again
            </Button>
          )}
          {isOther ? (
            <Button onClick={startOver}>{code ? 'Other code' : 'New room'}</Button>
          ) : (
            <ButtonLink to={{ screen: 'versus', id: deck.id }}>Play VS Computer</ButtonLink>
          )}
        </>
      }
    >
      {isOther && code && <RoomCode code={code} />}
      {message && <p>{message}</p>}
    </Notice>
  );
}
