import type { Avatar } from '@/modules/gamification';

/** An avatar: a glyph on a coloured disc, with an optional frame. */
export function AvatarView({
  avatar,
  size = 'md',
  label,
}: {
  avatar: Avatar;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  return (
    <span
      className={`avatar avatar--${size} avatar--frame-${avatar.frame}`}
      style={{ background: avatar.background }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {avatar.glyph}
    </span>
  );
}
