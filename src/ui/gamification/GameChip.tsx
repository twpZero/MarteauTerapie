import { Link } from 'react-router-dom';
import { avatarOf, balanceOf, streakFor, tenantGame } from '@/modules/gamification';
import { can } from '@/modules/tenancy';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { AvatarView } from './AvatarView';

/** Avatar, streak and coins in the header, linking to the rewards page. */
export function GameChip({ tenantId, userId }: { tenantId: string; userId: string }) {
  const { t, tn } = useI18n();
  const view = useRuntimeState((r) => {
    const enabled = tenantGame(r.state, tenantId).settings.enabled;
    if (!enabled) {
      return can(r.state, tenantId, userId, 'gamification.manage') ? { off: true as const } : null;
    }
    return {
      off: false as const,
      avatar: avatarOf(r.state, tenantId, userId),
      streak: streakFor(r.state, tenantId, userId, new Date().toISOString()).current,
      coins: balanceOf(r.state, tenantId, userId),
    };
  });
  if (!view) return null;
  if (view.off) {
    return (
      <Link to="/rewards" className="game-chip">
        {t('game.title')}
      </Link>
    );
  }
  return (
    <Link
      to="/rewards"
      className="game-chip"
      aria-label={t('game.chip', {
        streak: tn('game.days', view.streak),
        coins: view.coins,
      })}
    >
      <AvatarView avatar={view.avatar} size="sm" />
      <span>🔥 {view.streak}</span>
      <span>🪙 {view.coins}</span>
    </Link>
  );
}
