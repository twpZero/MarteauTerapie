import type { DocumentLoader } from 'jsonld';
import credentialsV2 from './contexts/credentials-v2.json';
import obV3 from './contexts/ob-v3p0-3.0.3.json';

import { OB_CONTEXT, VC_CONTEXT } from './contextUrls';

export { OB_CONTEXT, VC_CONTEXT };

/** Bundled copies: signing and checking never fetch anything, and a context cannot change. */
export const CONTEXTS: Record<string, unknown> = {
  [VC_CONTEXT]: credentialsV2,
  [OB_CONTEXT]: obV3,
};

export function documentLoader(extra: Record<string, unknown> = {}): DocumentLoader {
  return async (url) => {
    const document = extra[url] ?? CONTEXTS[url];
    if (!document) throw new Error(`Unknown JSON-LD context: ${url}`);
    return { contextUrl: null, documentUrl: url, document };
  };
}
