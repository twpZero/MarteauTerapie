import type { DomainEvent } from '@/core';
import { recognitionDrafts as r, recognitionModule } from '@/modules/recognition';
import { acme } from '@/modules/testing/org';
import { statementFor, statementId, type Statement } from '@/modules/xapi';
import { LrsClient, XapiHub, type LrsConfig } from '.';

const CONFIG: LrsConfig = {
  endpoint: 'https://lrs.example.org/xapi/',
  username: 'key',
  password: 'sécret',
  version: '1.0.3',
  homePage: 'https://app.example.org/#/',
};
const options = { homePage: CONFIG.homePage };

function settings() {
  const map = new Map<string, unknown>();
  return {
    map,
    get: <T>(k: string) => map.get(k) as T | undefined,
    set: async (k: string, v: unknown) => void (v === undefined ? map.delete(k) : map.set(k, v)),
  };
}

/** A fake LRS: stores statements by id, can be told to fail. */
function fakeLrs() {
  const stored = new Map<string, Statement>();
  const requests: { method: string; url: string; headers: Record<string, string> }[] = [];
  let down = false;
  const fetcher = async (url: string | URL | Request, init: RequestInit = {}) => {
    const method = init.method ?? 'GET';
    const headers = init.headers as Record<string, string>;
    requests.push({ method, url: String(url), headers });
    if (down) throw new TypeError('Failed to fetch');
    if (headers.Authorization !== `Basic ${btoa('key:sÃ©cret')}`) {
      return new Response(null, { status: 401 });
    }
    if (String(url).endsWith('/about')) return Response.json({ version: ['1.0.3', '2.0.0'] });
    if (method === 'GET') return Response.json({ statements: [] });
    const body = JSON.parse(String(init.body)) as Statement | Statement[];
    const list = Array.isArray(body) ? body : [body];
    if (method === 'POST' && list.some((s) => stored.has(s.id))) {
      return new Response(null, { status: 409 });
    }
    if (method === 'PUT' && stored.has(list[0]!.id)) return new Response(null, { status: 409 });
    list.forEach((s) => stored.set(s.id, s));
    return new Response(null, { status: method === 'PUT' ? 204 : 200 });
  };
  return {
    stored,
    requests,
    fetch: fetcher as typeof fetch,
    setDown: (v: boolean) => (down = v),
  };
}

async function org() {
  const h = await acme([recognitionModule]);
  await h.runtime.dispatch(
    r.saveBadge('olga', 'acme', 'recon', {
      name: 'Recon ready',
      icon: '🛰',
      color: '#1a7f5a',
      audience: 'everyone',
    }),
  );
  return h;
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('xAPI statements', () => {
  it('describes learning for an LRS, never answers or administration', async () => {
    const h = await org();
    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'sara'));
    const award = h.runtime.log().find((e) => e.event.type === 'recognition.badge.awarded')!.event;
    const s = statementFor(award, h.runtime.state, options)!;
    expect(s.id).toBe(statementId(award));
    expect(s.actor).toEqual({
      objectType: 'Agent',
      name: 'sara',
      account: { homePage: 'https://app.example.org', name: 'sara' },
    });
    expect(s.context.instructor?.account.name).toBe('tom');
    expect(s.verb.id).toBe('https://w3id.org/xapi/dod-isd/verbs/earned');
    expect(s.object.id).toBe('https://app.example.org/xapi/activities/acme/badge/recon');
    expect(s.object.definition.name).toEqual({ en: 'Recon ready' });
    expect(s.context.contextActivities.grouping[0]?.definition.name).toEqual({
      en: 'ACME Academy',
    });

    const flag = {
      ...award,
      id: 'e-flag',
      type: 'range.objective.submitted',
      actor: 'sara',
      object: { kind: 'objective', id: 'x1/flag' },
      payload: { lab: 'lab1', objective: 'flag', answer: 'FLAG{secret}' },
    } as DomainEvent;
    expect(JSON.stringify(statementFor(flag, h.runtime.state, options))).not.toContain('secret');
    const verdict = { ...flag, payload: { lab: 'lab1', objective: 'flag', verdict: false } };
    expect(statementFor(verdict, h.runtime.state, options)?.result).toEqual({ success: false });

    const created = h.runtime.log().find((e) => e.event.type === 'tenancy.tenant.created')!.event;
    expect(statementFor(created, h.runtime.state, options)).toBeUndefined();
  });
});

describe('LRS forwarding', () => {
  it('sends each learning statement once, in batches, and catches up after a failure', async () => {
    const h = await org();
    const lrs = fakeLrs();
    const store = settings();
    const hub = new XapiHub({ settings: store, fetch: lrs.fetch, retryMs: 10 });
    hub.start(h.runtime);
    expect(await hub.check(CONFIG)).toEqual(['1.0.3', '2.0.0']);
    await expect(hub.check({ ...CONFIG, password: 'wrong' })).rejects.toMatchObject({
      problem: 'refused',
      status: 401,
    });

    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'sara'));
    await hub.configure('acme', CONFIG);
    await hub.flush('acme');
    expect(lrs.stored.size).toBe(1);
    expect(hub.status('acme')).toMatchObject({ sent: 1, pending: 0 });
    const post = lrs.requests.find((q) => q.method === 'POST')!;
    expect(post.url).toBe('https://lrs.example.org/xapi/statements');
    expect(post.headers['X-Experience-API-Version']).toBe('1.0.3');

    // New learning goes out as it happens
    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'sam'));
    await settle();
    await hub.flush('acme');
    expect(lrs.stored.size).toBe(2);

    // The LRS is down: kept for later, with the error shown
    lrs.setDown(true);
    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'xena'));
    await settle();
    await hub.flush('acme');
    expect(hub.status('acme')).toMatchObject({ sent: 2, pending: 1, error: 'unreachable' });
    lrs.setDown(false);
    await new Promise((r) => setTimeout(r, 30));
    await hub.flush('acme');
    expect(hub.status('acme')).toMatchObject({ sent: 3, pending: 0 });
    expect(hub.status('acme')?.error).toBeUndefined();

    // A restarted device remembers what it sent
    hub.stop();
    const before = lrs.requests.length;
    const again = new XapiHub({ settings: store, fetch: lrs.fetch });
    again.start(h.runtime);
    await again.flush('acme');
    expect(lrs.requests.length).toBe(before);
    expect(again.status('acme')).toMatchObject({ sent: 3, pending: 0 });
    again.stop();
  });

  it('skips statements the LRS already holds, and starts over for a new LRS', async () => {
    const h = await org();
    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'sara'));
    await h.runtime.dispatch(r.award('tom', 'acme', 'recon', 'sam'));
    const lrs = fakeLrs();
    const sara = h.runtime.log().find((e) => e.event.type === 'recognition.badge.awarded')!.event;
    lrs.stored.set(statementId(sara), statementFor(sara, h.runtime.state, options)!);
    const store = settings();
    const hub = new XapiHub({ settings: store, fetch: lrs.fetch });
    hub.start(h.runtime);
    await hub.configure('acme', CONFIG);
    await hub.flush('acme');
    expect(lrs.stored.size).toBe(2);
    expect(lrs.requests.filter((q) => q.method === 'PUT')).toHaveLength(2);

    const other = fakeLrs();
    const moved = new XapiHub({ settings: store, fetch: other.fetch });
    moved.start(h.runtime);
    await moved.configure('acme', { ...CONFIG, endpoint: 'https://other.example.org/xapi' });
    await moved.flush('acme');
    expect(other.stored.size).toBe(2);
    await moved.configure('acme', undefined);
    expect(moved.config('acme')).toBeUndefined();
    expect(moved.status('acme')).toBeUndefined();
    hub.stop();
    moved.stop();
  });

  it('reports what the LRS answers', async () => {
    const fail = (status: number) => (async () => new Response(null, { status })) as typeof fetch;
    await expect(new LrsClient(CONFIG, fail(500)).check()).rejects.toThrow('failed (500)');
    await expect(new LrsClient(CONFIG, fail(500)).send([{ id: 'x' } as Statement])).rejects.toThrow(
      'failed (500)',
    );
    await expect(new LrsClient(CONFIG, fail(403)).check()).rejects.toThrow('refused (403)');
    await new LrsClient(CONFIG, fail(500)).send([]);
  });
});
