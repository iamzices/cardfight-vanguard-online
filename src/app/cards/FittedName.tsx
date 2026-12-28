import { classes } from '../ui/classes.ts';
import styles from './FittedName.module.css';
import { NamePlate, type NamePlateProps } from './NamePlate.tsx';

interface FittedNameProps extends Pick<NamePlateProps, 'of'> {
  /** Largest size of the letters. Long names and narrow places get smaller ones. */
  size?: 'm' | 'l';
}

/** A name on its plate, as large as its length and the width around it allow. */
export function FittedName({ of, size = 'm' }: FittedNameProps) {
  return (
    <span className={classes(styles.box, styles[size])}>
      <NamePlate of={of} className={styles.plate} />
    </span>
  );
}
