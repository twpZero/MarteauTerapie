import type { EventDraft, ObjectRef } from '@/core';
import type { FeedbackKind, FeedbackSettings, Relation } from './types';

const draft = (
  type: string,
  actor: string,
  tenant: string,
  object: ObjectRef,
  payload?: unknown,
): EventDraft => ({
  type,
  actor,
  object,
  context: { tenant, scope: { kind: 'tenant' } },
  ...(payload !== undefined ? { payload } : {}),
});
const request = (id: string) => ({ kind: 'feedbackRequest', id });

export interface RequestInput {
  kind: FeedbackKind;
  title: string;
  message?: string;
  link?: string;
  competency?: string;
  course?: string;
  reviewers?: string[];
  groups?: string[];
  open?: boolean;
  criteria: string[];
}

export interface ReviewInput {
  /** The person reviewed (the requester) */
  user: string;
  relation: Relation;
  ratings: number[];
  comment?: string;
}

export const feedbackDrafts = {
  saveSettings: (actor: string, tenant: string, settings: FeedbackSettings) =>
    draft('feedback.settings.saved', actor, tenant, { kind: 'tenant', id: tenant }, settings),
  open: (actor: string, tenant: string, id: string, input: RequestInput) =>
    draft('feedback.request.opened', actor, tenant, request(id), input),
  close: (actor: string, tenant: string, id: string) =>
    draft('feedback.request.closed', actor, tenant, request(id)),
  review: (actor: string, tenant: string, id: string, input: ReviewInput) =>
    draft('feedback.review.submitted', actor, tenant, request(id), input),
  rateCourse: (
    actor: string,
    tenant: string,
    course: string,
    input: { user: string; relation: Relation; rating: number; comment?: string },
  ) => draft('feedback.course.rated', actor, tenant, { kind: 'course', id: course }, input),
};
