import type { TextTranslator } from '@/modules/catalog';

// The browser's own translator, on the device. Not in TypeScript's DOM types yet.
// https://developer.chrome.com/docs/ai/translator-api
interface Languages {
  sourceLanguage: string;
  targetLanguage: string;
}
interface BrowserTranslator {
  availability(
    languages: Languages,
  ): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(
    options: Languages & { signal: AbortSignal; monitor: (m: EventTarget) => void },
  ): Promise<{ translate(text: string): Promise<string>; destroy(): void }>;
}

const api = () => (globalThis as { Translator?: BrowserTranslator }).Translator;

export const browserTranslator: TextTranslator = {
  async availability(sourceLanguage, targetLanguage) {
    try {
      const status = await api()?.availability({ sourceLanguage, targetLanguage });
      if (!status || status === 'unavailable') return 'unavailable';
      return status === 'available' ? 'ready' : 'download';
    } catch {
      // Turned off by a policy, for example
      return 'unavailable';
    }
  },
  async open(sourceLanguage, targetLanguage, { signal, onProgress }) {
    const Translator = api();
    if (!Translator) throw new Error('No translator in this browser');
    const translator = await Translator.create({
      sourceLanguage,
      targetLanguage,
      signal,
      monitor: (m) =>
        m.addEventListener('downloadprogress', (e) => onProgress((e as ProgressEvent).loaded)),
    });
    return {
      translate: (text) => translator.translate(text),
      close: () => translator.destroy(),
    };
  },
};
