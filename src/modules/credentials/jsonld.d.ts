// The parts of jsonld (v9) we use; the published types describe an older version.
declare module 'jsonld' {
  export interface RemoteDocument {
    contextUrl: string | null;
    documentUrl: string;
    document: unknown;
  }
  export type DocumentLoader = (url: string) => Promise<RemoteDocument>;
  export function canonize(
    input: unknown,
    options: {
      algorithm?: 'RDFC-1.0';
      format: 'application/n-quads';
      documentLoader: DocumentLoader;
      safe?: boolean;
    },
  ): Promise<string>;
  const jsonld: { canonize: typeof canonize };
  export default jsonld;
}
