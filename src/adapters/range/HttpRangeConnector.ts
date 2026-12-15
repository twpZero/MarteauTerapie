import type {
  CheckResult,
  LabSession,
  RangeConfig,
  RangeConnector,
  Scenario,
  ScenarioSummary,
  StartRequest,
} from '@/modules/range';

type Fetch = typeof fetch;

export class RangeRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'RangeRequestError';
  }
}

/**
 * Connector for any range that speaks the JSON contract in docs/range-api.md.
 * Requests are plain JSON over HTTPS; the range decides how to authenticate users
 * (cookies of its own sign-on, for example).
 */
export class HttpRangeConnector implements RangeConnector {
  readonly id: string;
  readonly name: string;
  private readonly base: string;

  constructor(
    config: Pick<RangeConfig, 'id' | 'name' | 'url'>,
    private readonly fetchFn: Fetch = (...args) => fetch(...args),
  ) {
    this.id = config.id;
    this.name = config.name;
    this.base = config.url.replace(/\/+$/, '');
  }

  listScenarios(): Promise<ScenarioSummary[]> {
    return this.call('GET', '/scenarios');
  }

  getScenario(id: string): Promise<Scenario> {
    return this.call('GET', `/scenarios/${encodeURIComponent(id)}`);
  }

  startLab(request: StartRequest): Promise<LabSession> {
    return this.call('POST', '/labs', request);
  }

  status(session: string): Promise<LabSession> {
    return this.call<LabSession>('GET', `/labs/${encodeURIComponent(session)}`).catch((e) => {
      if (e instanceof RangeRequestError && e.status === 404) {
        return { id: session, scenario: '', state: 'gone', access: { kind: 'url', url: '' } };
      }
      throw e;
    });
  }

  async exec(session: string, command: string): Promise<string> {
    const r = await this.call<{ output: string }>(
      'POST',
      `/labs/${encodeURIComponent(session)}/exec`,
      { command },
    );
    return r.output;
  }

  check(session: string, objective: string, answer?: string): Promise<CheckResult> {
    return this.call(
      'POST',
      `/labs/${encodeURIComponent(session)}/objectives/${encodeURIComponent(objective)}/check`,
      answer === undefined ? {} : { answer },
    );
  }

  async stopLab(session: string): Promise<void> {
    await this.call('DELETE', `/labs/${encodeURIComponent(session)}`);
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.fetchFn(`${this.base}${path}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const text = await response.text();
    let data: unknown;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      if (response.ok)
        throw new RangeRequestError('The range sent an answer that is not JSON', 502);
    }
    if (!response.ok) {
      const message = (data as { error?: unknown } | undefined)?.error;
      throw new RangeRequestError(
        typeof message === 'string' ? message : `The range answered ${response.status}`,
        response.status,
      );
    }
    return data as T;
  }
}
