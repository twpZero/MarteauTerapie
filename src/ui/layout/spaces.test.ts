import { describe, expect, it } from 'vitest';
import { placeOf, type Space } from './spaces';

const spaces: Space[] = [
  { id: 'home', to: '/', label: 'nav.home', icon: '', tabs: [] },
  {
    id: 'learn',
    to: '/learn',
    label: 'space.learn',
    icon: '',
    tabs: [
      { to: '/catalog', label: 'nav.catalog', about: 'space.about.catalog', also: ['/courses/*'] },
      {
        to: '/competencies',
        label: 'nav.skills',
        about: 'space.about.skills',
        also: ['/competencies/*'],
      },
    ],
  },
  {
    id: 'teach',
    to: '/teach',
    label: 'space.teach',
    icon: '',
    tabs: [{ to: '/catalog/gaps', label: 'gaps.link', about: 'space.about.gaps' }],
  },
  {
    id: 'manage',
    to: '/manage',
    label: 'space.manage',
    icon: '',
    tabs: [{ to: '/competencies/manage', label: 'skills.manage', about: 'space.about.framework' }],
  },
];

const where = (path: string) => {
  const place = placeOf(spaces, path);
  return place && [place.space.id, place.tab?.to];
};

describe('placeOf', () => {
  it('finds a tab by its own address', () => {
    expect(where('/catalog')).toEqual(['learn', '/catalog']);
    expect(where('/catalog/gaps')).toEqual(['teach', '/catalog/gaps']);
  });

  it('prefers an exact tab address over a pattern of another tab', () => {
    expect(where('/competencies/manage')).toEqual(['manage', '/competencies/manage']);
    expect(where('/competencies/ecsf.skill')).toEqual(['learn', '/competencies']);
  });

  it('places sub-pages by the pattern their tab claims', () => {
    expect(where('/courses/c1')).toEqual(['learn', '/catalog']);
  });

  it('places a space’s own page in that space without a tab', () => {
    expect(where('/teach')).toEqual(['teach', undefined]);
  });

  it('leaves home and unknown pages outside the spaces', () => {
    expect(where('/')).toBeUndefined();
    expect(where('/nowhere')).toBeUndefined();
  });
});
