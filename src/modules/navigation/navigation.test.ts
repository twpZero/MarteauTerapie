import { InMemoryEventStore, Runtime } from '@/core';
import { navigationModule, pageViewed, type NavigationState } from '.';

describe('navigation module', () => {
  it('counts page views per path', async () => {
    const runtime = new Runtime({ store: new InMemoryEventStore(), node: 'n' }).use(
      navigationModule,
    );
    await runtime.start();
    await runtime.dispatch(pageViewed('u', 't', '/'));
    await runtime.dispatch(pageViewed('u', 't', '/activity'));
    await runtime.dispatch(pageViewed('u', 't', '/'));
    expect(runtime.state.get<NavigationState>('navigation')).toEqual({
      views: { '/': 2, '/activity': 1 },
      lastPage: '/',
    });
  });

  it('requires a path', async () => {
    const runtime = new Runtime({ store: new InMemoryEventStore(), node: 'n' }).use(
      navigationModule,
    );
    await expect(runtime.dispatch({ ...pageViewed('u', 't', '/'), payload: {} })).rejects.toThrow(
      'path is required',
    );
  });
});
