import type { StateView } from '@/core';
import { awardOf, tenantRecognition } from '../recognition';
import { gradeOf, gradeTitle, pick, rankOf, trainerOf, trainersOf } from '../trainers';
import { badgeAchievement, badgeImage, type AchievementInput } from './credential';
import type { CredentialRequest } from './types';

const TRAINER_COLOR = '#1a7f5a';

/**
 * What a request certifies, in the issuer's language, and when it was awarded; undefined
 * once it's no longer held (revoked, or the trainer withdrawn from the programme).
 */
export function achievementFor(
  state: StateView,
  tenant: string,
  request: CredentialRequest,
  locale: 'en' | 'fr',
): { achievement: AchievementInput; awardedAt: string } | undefined {
  const { kind, badge: id, user } = request;
  if (kind === 'badge') {
    const badge = tenantRecognition(state, tenant).badges[id];
    const award = awardOf(state, tenant, user, id);
    if (!badge || !award || award.revoked || award.event !== request.award) return undefined;
    return { achievement: badgeAchievement(badge), awardedAt: award.at };
  }
  const programme = trainersOf(state, tenant);
  const framework = programme.framework;
  const trainer = trainerOf(state, tenant, user);
  if (!framework || !trainer) return undefined;
  const text = (t: Parameters<typeof pick>[0]) => pick(t, locale);

  if (kind === 'trainer-badge') {
    const b = framework.badges.find((x) => x.id === id);
    const award = trainer.badges[id];
    if (!b || award?.event !== request.award) return undefined;
    return {
      achievement: {
        kind,
        id,
        name: `${b.id} · ${text(b.title)}`,
        description: text(b.step),
        criteria: `${text(b.keyPoints)} ${text(b.evidence)}`,
        image: badgeImage({ icon: '🎖', color: TRAINER_COLOR }),
      },
      awardedAt: award.at,
    };
  }
  if (kind === 'trainer-achievement') {
    const a = framework.achievements.find((x) => x.id === id);
    const award = trainer.achievements[id];
    if (!a || award?.event !== request.award) return undefined;
    return {
      achievement: {
        kind,
        id,
        name: text(a.title),
        description: text(a.how),
        criteria: text(a.how),
        image: badgeImage({ icon: '🏆', color: TRAINER_COLOR }),
      },
      awardedAt: award.at,
    };
  }
  const level = Number(id);
  const grade = gradeOf(framework, level);
  const award = trainer.grades.find((g) => g.grade === level && g.event === request.award);
  if (!grade || !award) return undefined;
  const rank = rankOf(framework, programme.settings.theme, level);
  const title = gradeTitle(grade, trainer.feminine, locale);
  return {
    achievement: {
      kind,
      id,
      name: rank ? `${title} (${text(rank.name)})` : title,
      description: text(grade.opens),
      criteria: text(grade.exam),
      image: badgeImage({ icon: String(level), color: TRAINER_COLOR }),
    },
    awardedAt: award.at,
  };
}
