/** A four-pointed spark: this card has an ability that can be used now. */
export function AbilityIcon({ title }: { title?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" role="img" aria-label={title} aria-hidden={!title}>
      <path
        d="M12 1.6c1.1 6.2 4.2 9.3 10.4 10.4C16.2 13.1 13.1 16.2 12 22.4 10.9 16.2 7.8 13.1 1.6 12 7.8 10.9 10.9 7.8 12 1.6z"
        fill="currentColor"
      />
    </svg>
  );
}
