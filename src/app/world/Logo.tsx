import { useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import { NAME } from '../name.ts';
import { EASE_OUT, isCalm } from '../ui/motion.ts';
import styles from './Logo.module.css';
import logo from './logo.webp';

/**
 * The name of the game, one em tall. `gleams` lets light run across it now and then. It travels between the start page
 * and the navigation of all others.
 */
export function Logo({ gleams = false }: { gleams?: boolean }) {
  const place = useRef<HTMLSpanElement>(null);
  /** Where index.html shows it. That logo is only there until the first page is, and not for any page after it. */
  const [before] = useState(() => document.querySelector('#root > img')?.getBoundingClientRect());
  useLayoutEffect(() => {
    const now = place.current!.getBoundingClientRect();
    if (!before || now.width === 0 || isCalm()) return;
    const from = `translate(${before.x - now.x}px, ${before.y - now.y}px) scale(${before.width / now.width})`;
    place.current!.animate({ transform: [from, 'none'] }, { duration: 420, easing: EASE_OUT });
  }, [before]);
  return (
    <ViewTransition name="logo" default="none" share="travels">
      <span ref={place} className={styles.logo}>
        <img src={logo} width={600} height={258} alt={NAME} draggable={false} />
        {gleams && <i className={styles.gleam} />}
      </span>
    </ViewTransition>
  );
}
