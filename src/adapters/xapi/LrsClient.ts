import type { Statement } from '@/modules/xapi';

export interface LrsConfig {
  /** The LRS's xAPI endpoint, e.g. https://lrs.example.org/xapi/ */
  endpoint: string;
  /** Basic auth key and secret from the LRS. */
  username: string;
  password: string;
  version: '1.0.3' | '2.0.0';
  /** Base for activity ids and learner accounts; defaults to the app's address. */
  homePage: string;
}

/** Why the LRS could not be used: shown to people in their language by the UI. */
export type LrsProblem = 'unreachable' | 'refused' | 'failed';

export class LrsError extends Error {
  constructor(
    readonly problem: LrsProblem,
    readonly status?: number,
  ) {
    super(status ? `${problem} (${status})` : problem);
  }
}

const fail = (status: number) =>
  new LrsError(status === 401 || status === 403 ? 'refused' : 'failed', status);

type Fetch = typeof fetch;

/** Talks to a Learning Record Store's statements resource. */
export class LrsClient {
  private readonly base: string;

  constructor(
    private readonly config: LrsConfig,
    private readonly fetcher: Fetch = (...args) => fetch(...args),
  ) {
    this.base = config.endpoint.replace(/\/+$/, '');
  }

  private headers(): Record<string, string> {
    const auth = btoa(
      unescape(encodeURIComponent(`${this.config.username}:${this.config.password}`)),
    );
    return {
      Authorization: `Basic ${auth}`,
      'X-Experience-API-Version': this.config.version,
      'Content-Type': 'application/json',
    };
  }

  private async call(path: string, init: RequestInit): Promise<Response> {
    try {
      return await this.fetcher(`${this.base}${path}`, init);
    } catch {
      // Network failure, blocked by CORS, or an address that does not answer.
      throw new LrsError('unreachable');
    }
  }

  /** Checks that the endpoint answers and the credentials are accepted. */
  async check(): Promise<string[]> {
    const about = await this.call('/about', { headers: this.headers() });
    if (!about.ok) throw fail(about.status);
    const versions =
      ((await about.json().catch(() => ({}))) as { version?: string[] }).version ?? [];
    const probe = await this.call('/statements?limit=1', { headers: this.headers() });
    if (!probe.ok) throw fail(probe.status);
    return versions;
  }

  /**
   * Sends a batch. Statements already stored with the same id are fine: the ids come from
   * the events, so a statement can only exist once.
   */
  async send(statements: Statement[]): Promise<void> {
    if (statements.length === 0) return;
    const res = await this.call('/statements', {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(statements),
    });
    if (res.ok) return;
    if (res.status !== 409) throw fail(res.status);
    // Some statement already exists: send one by one and skip those.
    for (const s of statements) {
      const one = await this.call(`/statements?statementId=${encodeURIComponent(s.id)}`, {
        method: 'PUT',
        headers: this.headers(),
        body: JSON.stringify(s),
      });
      if (!one.ok && one.status !== 409) throw fail(one.status);
    }
  }
}
