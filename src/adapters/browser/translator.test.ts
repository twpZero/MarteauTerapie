import { browserTranslator } from './translator';

const stub = (translator: unknown) => vi.stubGlobal('Translator', translator);
const options = () => ({ signal: new AbortController().signal, onProgress: vi.fn() });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('browser translator', () => {
  it('is unavailable without the API, the languages or the permission', async () => {
    expect(await browserTranslator.availability('en', 'fr')).toBe('unavailable');
    await expect(browserTranslator.open('en', 'fr', options())).rejects.toThrow('No translator');
    stub({ availability: async () => 'unavailable' });
    expect(await browserTranslator.availability('en', 'fr')).toBe('unavailable');
    stub({ availability: () => Promise.reject(new DOMException('', 'NotAllowedError')) });
    expect(await browserTranslator.availability('en', 'fr')).toBe('unavailable');
  });

  it('tells a download from a model that is there', async () => {
    for (const [status, expected] of [
      ['downloadable', 'download'],
      ['downloading', 'download'],
      ['available', 'ready'],
    ]) {
      stub({ availability: async () => status });
      expect(await browserTranslator.availability('fr', 'en')).toBe(expected);
    }
  });

  it('reports the download, translates and closes', async () => {
    const destroy = vi.fn();
    const create = vi.fn(async (o: { monitor: (m: EventTarget) => void }) => {
      const m = new EventTarget();
      o.monitor(m);
      m.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded: 0.5 }));
      return { translate: async (x: string) => `fr:${x}`, destroy };
    });
    stub({ create });
    const o = options();
    const session = await browserTranslator.open('en', 'fr', o);
    expect(create.mock.calls[0]![0]).toMatchObject({
      sourceLanguage: 'en',
      targetLanguage: 'fr',
      signal: o.signal,
    });
    expect(o.onProgress).toHaveBeenCalledWith(0.5);
    expect(await session.translate('Hi')).toBe('fr:Hi');
    session.close();
    expect(destroy).toHaveBeenCalled();
  });
});
