import type { CredentialKind } from '@/modules/credentials';
import { gradeOf, gradeTitle, type Trainer, type TrainerFramework } from '@/modules/trainers';
import { CredentialState, useCredentialRequest } from '../credentials/CredentialPanel';
import { RecipientFields, useRecipient } from '../credentials/Recipient';
import { useI18n } from '../i18n/I18nProvider';
import { useText } from './useTrainers';

interface Item {
  kind: CredentialKind;
  id: string;
  award: string;
  name: string;
  at: string;
}

/**
 * On a trainer's own page: their micro-badges, achievements and grades as Open Badges
 * credentials, in their name, to keep or show to a client.
 */
export function CredentialsSection({
  framework,
  trainer,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
}) {
  const { t, locale } = useI18n();
  const text = useText();
  const recipient = useRecipient();
  const items = (
    [
      ...trainer.grades.map((g) => ({
        kind: 'trainer-grade' as const,
        id: String(g.grade),
        award: g.event,
        name: gradeTitle(gradeOf(framework, g.grade), trainer.feminine, locale),
        at: g.at,
      })),
      ...framework.achievements.map((a) => ({
        kind: 'trainer-achievement' as const,
        id: a.id,
        award: trainer.achievements[a.id]?.event,
        name: text(a.title),
        at: trainer.achievements[a.id]?.at ?? '',
      })),
      ...framework.badges.map((b) => ({
        kind: 'trainer-badge' as const,
        id: b.id,
        award: trainer.badges[b.id]?.event,
        name: `${b.id} · ${text(b.title)}`,
        at: trainer.badges[b.id]?.at ?? '',
      })),
    ] as (Omit<Item, 'award'> & { award: string | undefined })[]
  ).filter((x): x is Item => !!x.award);
  if (items.length === 0) return null;
  return (
    <>
      <h2>{t('trainers.credentials')}</h2>
      <p className="muted">{t('trainers.credentialsHint')}</p>
      <RecipientFields recipient={recipient} />
      <ul className="plain stack-tight">
        {items.map((x) => (
          <Row key={`${x.kind}/${x.id}/${x.award}`} item={x} recipient={recipient} />
        ))}
      </ul>
    </>
  );
}

function Row({ item, recipient }: { item: Item; recipient: ReturnType<typeof useRecipient> }) {
  const { locale } = useI18n();
  const { current } = useCredentialRequest(item.kind, item.id, item.award);
  return (
    <li className={`credential-row${current?.issued ? ' is-earned' : ''}`}>
      <span>
        <strong>{item.name}</strong>{' '}
        <span className="muted">{new Date(item.at).toLocaleDateString(locale)}</span>
      </span>
      <span className="inline">
        <CredentialState {...item} recipient={recipient} />
      </span>
    </li>
  );
}
