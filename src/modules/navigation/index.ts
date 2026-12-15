import { defineModule, defineProjection, Verbs, type EventDraft } from '@/core';

export interface NavigationState {
  /** page path -> view count */
  views: Record<string, number>;
  lastPage?: string;
}

export const navigationProjection = defineProjection<NavigationState>({
  name: 'navigation',
  initial: () => ({ views: {} }),
  apply: (s, e) => {
    if (e.type !== 'navigation.page.viewed') return s;
    const page = e.object.id;
    return { views: { ...s.views, [page]: (s.views[page] ?? 0) + 1 }, lastPage: page };
  },
});

export const navigationModule = defineModule({
  id: 'navigation',
  eventTypes: {
    'navigation.page.viewed': {
      verb: Verbs.experienced,
      validate: (p) =>
        typeof (p as { path?: unknown }).path === 'string' ? [] : ['path is required'],
    },
  },
  projections: [navigationProjection],
});

export function pageViewed(actor: string, tenant: string, path: string): EventDraft {
  return {
    type: 'navigation.page.viewed',
    actor,
    object: { kind: 'page', id: path },
    context: { tenant, scope: { kind: 'private', userId: actor } },
    payload: { path },
  };
}
