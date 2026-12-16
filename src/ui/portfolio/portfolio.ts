import { canonicalize, fromBase64Url, toBase64Url, utf8, type SigningIdentity } from '@/core';
import { didKey, publicKeyOfDid, type SignedCredential } from '@/modules/credentials';

/**
 * What a learner shows of themselves outside the platform. Badges and coverage are the
 * learner's own statement; only Open Badges credentials are vouched for by the organisation.
 */
export interface Portfolio {
  v: 1;
  name: string;
  organisation: string;
  at: string;
  badges: { name: string; icon: string; at: string; credential?: SignedCredential }[];
  profiles: { name: string; reached: number; total: number; target?: boolean }[];
  trainer?: { rank: string; title: string; grade: number; earned: number; total: number };
  /** A teacher's brief: roughly how much they taught, and the micro-badges they earned. */
  teaching?: {
    /** Hours of live teaching reached: 0, 20, 100, 1000 or 10000 */
    tier: number;
    sessions?: number;
    courses?: number;
    labs?: number;
    badges: { id: string; title: string; at: string; credential?: SignedCredential }[];
  };
}

/** Signed by the device key of its holder, so it can't be changed once shared. */
export interface SignedPortfolio extends Portfolio {
  /** did:key of the key that signed it */
  holder: string;
  sig: string;
}

const ALGO = { name: 'Ed25519' } as const;
const bytesOf = (p: Portfolio & { holder: string }) =>
  utf8.encode(canonicalize(p)) as Uint8Array<ArrayBuffer>;

export async function signPortfolio(
  portfolio: Portfolio,
  key: SigningIdentity,
): Promise<SignedPortfolio> {
  const body = { ...portfolio, holder: didKey(key.publicKey) };
  const sig = await crypto.subtle.sign(ALGO, key.privateKey, bytesOf(body));
  return { ...body, sig: toBase64Url(new Uint8Array(sig)) };
}

/** The signature matches the holder's key: nothing was changed after signing. */
export async function verifyPortfolio(signed: SignedPortfolio): Promise<boolean> {
  try {
    const { sig, ...body } = signed;
    const key = await crypto.subtle.importKey(
      'raw',
      fromBase64Url(publicKeyOfDid(body.holder)),
      ALGO,
      false,
      ['verify'],
    );
    return await crypto.subtle.verify(ALGO, key, fromBase64Url(sig), bytesOf(body));
  } catch {
    return false;
  }
}

async function through(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const input = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(bytes);
      c.close();
    },
  });
  return new Uint8Array(
    await new Response(
      input.pipeThrough(stream as TransformStream<Uint8Array, Uint8Array>),
    ).arrayBuffer(),
  );
}

/** Compressed for a link: the data stays in the fragment, which browsers never send. */
export async function encodePortfolio(signed: SignedPortfolio): Promise<string> {
  return toBase64Url(
    await through(utf8.encode(JSON.stringify(signed)), new CompressionStream('deflate-raw')),
  );
}

const isSigned = (v: unknown): v is SignedPortfolio => {
  const p = v as Partial<SignedPortfolio> | null;
  return (
    !!p &&
    p.v === 1 &&
    typeof p.name === 'string' &&
    typeof p.organisation === 'string' &&
    typeof p.at === 'string' &&
    typeof p.holder === 'string' &&
    typeof p.sig === 'string' &&
    Array.isArray(p.badges) &&
    Array.isArray(p.profiles)
  );
};

/** Reads a portfolio from a link or a file; undefined when it's damaged or not one. */
export async function decodePortfolio(text: string): Promise<SignedPortfolio | undefined> {
  try {
    const json = text.trim().startsWith('{')
      ? text
      : utf8.decode(
          await through(fromBase64Url(text.trim()), new DecompressionStream('deflate-raw')),
        );
    const value: unknown = JSON.parse(json);
    return isSigned(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export const portfolioPath = (data: string) => `/portfolio/shared?d=${data}`;
