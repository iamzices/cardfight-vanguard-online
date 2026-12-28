import { Button, type ButtonProps } from './Button.tsx';
import { CopyButton } from './CopyButton.tsx';
import { ShareIcon } from './icons.tsx';
import { isTouched } from './useMedia.ts';

interface ShareLinkProps extends Omit<ButtonProps, 'onClick' | 'icon' | 'children'> {
  title: string;
  url: string;
  /** Without words, where there is little room. */
  brief?: boolean;
}

/** Hands a link on: with the share sheet of a phone, and by copying it everywhere else. */
export function ShareLink({ title, url, brief = false, ...rest }: ShareLinkProps) {
  const message = { title, url };
  const words = (label: string) => (brief ? { 'aria-label': label } : { children: label });
  if (!isTouched() || !navigator.canShare?.(message))
    return <CopyButton text={url} {...words('Copy link')} {...rest} />;
  return (
    <Button
      icon={<ShareIcon />}
      // Closing the share sheet without choosing anything is no error.
      onClick={() => navigator.share(message).catch(() => {})}
      {...words('Share link')}
      {...rest}
    />
  );
}
