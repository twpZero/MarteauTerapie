import type { Badge } from '@/modules/recognition';

export function BadgeIcon({ badge, earned = true }: { badge: Badge; earned?: boolean }) {
  return (
    <span
      className={earned ? 'badge-icon' : 'badge-icon badge-icon--locked'}
      style={{ borderColor: badge.color, background: earned ? badge.color : undefined }}
      aria-hidden="true"
    >
      {badge.icon}
    </span>
  );
}
