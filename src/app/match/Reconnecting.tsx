import { Title } from '../page/Title.tsx';
import { ButtonLink } from '../ui/Button.tsx';
import { Backdrop } from '../world/Backdrop.tsx';
import styles from './Reconnecting.module.css';

/** On the way back to a friend's match after a reload. Only shown if that takes a moment. */
export function Reconnecting() {
  return (
    <main className={styles.screen}>
      <Backdrop nation={null} />
      <Title tab="Match" className={styles.title}>
        Reconnecting
      </Title>
      <ButtonLink to={{ screen: 'home' }} className={styles.leave}>
        Leave
      </ButtonLink>
    </main>
  );
}
