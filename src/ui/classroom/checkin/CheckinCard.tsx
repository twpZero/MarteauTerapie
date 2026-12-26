import { useState, type FormEvent } from 'react';
import {
  checkinDrafts as d,
  OPINIONS,
  questionsFor,
  type OpinionItem,
  type Questions,
} from '@/modules/checkin';
import type { LiveSession } from '@/modules/classroom';
import { RATINGS } from '@/modules/assessment';
import { useRatingLabel } from '../../assessment/ratingLabel';
import { ErrorText } from '../../common/ErrorText';
import { useAction } from '../../common/useAction';
import { useFramework, useLocalized } from '../../competency/common';
import { RatingInput } from '../../feedback/RatingInput';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useOrg } from '../../session/RequireOrg';
import { keyProblem } from '../keys';
import { useNow } from '../signin/useNow';

/** Enough to answer in under a minute: a session with more skills folds the rest. */
const SHOWN = 6;

/** What a learner is asked about a session: where they stand, then what they thought of it. */
export function CheckinCard({ session }: { session: LiveSession }) {
  const { t } = useI18n();
  const { userId } = useOrg();
  const now = useNow(30_000);
  const asked = useRuntimeState((r) => questionsFor(r.state, session, userId, now));
  const [sent, setSent] = useState(false);
  // The form stays as it was opened, even if its moment passes while someone answers
  const [open, setOpen] = useState<Questions>();
  const questions = open ?? asked;
  if (!questions.place && !questions.opinion)
    return sent ? (
      <p className="callout" role="status">
        {t('checkin.thanks')}
      </p>
    ) : null;
  return (
    <CheckinForm
      key={`${questions.place?.moment}:${questions.opinion}`}
      session={session}
      questions={questions}
      onStart={() => setOpen(questions)}
      onSent={() => {
        setSent(true);
        setOpen(undefined);
      }}
    />
  );
}

function CheckinForm({
  session,
  questions: { place, opinion },
  onStart,
  onSent,
}: {
  session: LiveSession;
  questions: Questions;
  onStart: () => void;
  onSent: () => void;
}) {
  const { t, tn } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [ratings, setRatings] = useState<Record<string, 1 | 2 | 3 | 4>>({});
  const [scores, setScores] = useState<Partial<Record<OpinionItem, number>>>({});
  const [comment, setComment] = useState('');
  const send = useAction(async () => {
    if (place && Object.keys(ratings).length)
      await dispatch(d.place(userId, tenantId, session.id, { moment: place.moment, ratings }));
    if (opinion && Object.keys(scores).length)
      await dispatch(
        d.opinion(userId, tenantId, session.id, {
          when: opinion,
          scores,
          ...(comment.trim() ? { comment: comment.trim() } : {}),
        }),
      );
    onSent();
  });
  const problem = keyProblem(send.error);
  const answered = Object.keys(ratings).length + Object.keys(scores).length > 0;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send.run();
  };
  const rows = (skills: string[]) => (
    <ul className="plain checkin__skills">
      {skills.map((id) => (
        <SkillRow
          key={id}
          id={id}
          value={ratings[id]}
          onChange={(v) => {
            onStart();
            setRatings((all) => ({ ...all, [id]: v }));
          }}
        />
      ))}
    </ul>
  );
  return (
    <section className="card stack" aria-labelledby="checkin-title">
      <h2 id="checkin-title">
        {t(
          place ? `checkin.${place.moment}` : opinion === 'later' ? 'checkin.later' : 'checkin.end',
        )}
      </h2>
      <form className="stack" onSubmit={submit} aria-labelledby="checkin-title">
        {place && (
          <>
            <p className="hint">{t('checkin.placeHint')}</p>
            {rows(place.skills.slice(0, SHOWN))}
            {place.skills.length > SHOWN && (
              <details>
                <summary>{tn('checkin.more', place.skills.length - SHOWN)}</summary>
                {rows(place.skills.slice(SHOWN))}
              </details>
            )}
          </>
        )}
        {opinion && (
          <>
            {place && <h3>{t('checkin.end')}</h3>}
            {OPINIONS[opinion].map((item) => (
              <RatingInput
                key={item}
                legend={t(`checkin.item.${item}`)}
                name={`opinion-${item}`}
                value={scores[item]}
                optional
                onChange={(v) => {
                  onStart();
                  setScores((all) => ({ ...all, [item]: v }));
                }}
              />
            ))}
            <label>
              {t(opinion === 'later' ? 'checkin.commentLater' : 'checkin.comment')}
              <textarea
                rows={2}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
          </>
        )}
        <p className="hint">{t('checkin.notAnonymous')}</p>
        <p>
          <button type="submit" disabled={!answered || send.pending}>
            {t('checkin.send')}
          </button>
        </p>
      </form>
      {problem ? (
        <p role="alert" className="error">
          {t('checkin.noKey')}
        </p>
      ) : (
        <ErrorText error={send.error} />
      )}
    </section>
  );
}

function SkillRow({
  id,
  value,
  onChange,
}: {
  id: string;
  value: number | undefined;
  onChange: (v: 1 | 2 | 3 | 4) => void;
}) {
  const framework = useFramework();
  const loc = useLocalized();
  const label = useRatingLabel();
  const skill = loc.name(framework.competencies[id], id);
  return (
    <li>
      <fieldset>
        <legend>{skill}</legend>
        <div className="checkin__levels">
          {RATINGS.map((n) => (
            <label key={n}>
              <input
                type="radio"
                name={`place-${id}`}
                checked={value === n}
                onChange={() => onChange(n)}
              />
              <span>{label(n)}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </li>
  );
}
