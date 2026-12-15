import { labSpecErrors, labSpecFrom, flagMatches } from '@/modules/range';
import {
  HttpRangeConnector,
  initialShell,
  MockRangeConnector,
  PRACTICE_SCENARIOS,
  RangeRequestError,
  resolvePath,
  runCommand,
  tokenize,
  type Machine,
} from '.';

const machine: Machine = {
  hostname: 'box',
  user: 'me',
  home: '/home/me',
  files: {
    '/home/me/notes.txt': 'alpha\nbeta\nalpha beta\n',
    '/home/me/.secret': 'hidden\n',
    '/var/log/app.log': 'b\na\nb\nb\n',
  },
  commands: [
    { match: 'stop', output: 'stopped', effect: 'stopped', unless: 'stopped' },
    { match: 'stop', output: 'already stopped' },
    { match: 'status', output: 'up', unless: 'stopped' },
    { match: 'status', output: 'down' },
  ],
};

function shell(m = machine) {
  let state = initialShell(m);
  return (line: string) => {
    const r = runCommand(m, state, line);
    state = r.state;
    return r;
  };
}

describe('simulated shell', () => {
  it('parses words and paths', () => {
    expect(tokenize(`grep -i "a b" 'c d' e`)).toEqual(['grep', '-i', 'a b', 'c d', 'e']);
    expect(tokenize(`echo ""`)).toEqual(['echo', '']);
    expect(resolvePath(machine, '/home/me', '../../var/./log')).toBe('/var/log');
    expect(resolvePath(machine, '/var', '~/notes.txt')).toBe('/home/me/notes.txt');
  });

  it('walks the file system', () => {
    const run = shell();
    expect(run('pwd').output).toBe('/home/me');
    expect(run('ls').output).toBe('notes.txt');
    expect(run('ls -a').output).toBe('.secret  notes.txt');
    expect(run('ls /').output).toBe('home/  var/');
    expect(run('ls /nope').output).toContain('No such file');
    expect(run('cd /var/log').output).toBe('');
    expect(run('pwd').output).toBe('/var/log');
    expect(run('cat app.log ../missing').output).toBe(
      'b\na\nb\nb\ncat: ../missing: No such file or directory',
    );
    expect(run('cat /var').output).toBe('cat: /var: Is a directory');
    expect(run('cd nowhere').output).toContain('No such file');
    expect(run('cd').output).toBe('');
    expect(run('whoami').output).toBe('me');
    expect(run('hostname').output).toBe('box');
    expect(run('echo hi there').output).toBe('hi there');
    expect(run('help').output).toContain('Available commands');
    expect(run('clear').clear).toBe(true);
    expect(run('history').output).toContain('   1  pwd');
    expect(run('rm -rf /').output).toBe('rm: command not found');
    expect(run('   ').output).toBe('');
  });

  it('searches and counts with pipes', () => {
    const run = shell();
    expect(run('grep alpha notes.txt').output).toBe('alpha\nalpha beta');
    expect(run('grep -c alpha notes.txt').output).toBe('2');
    expect(run('grep -v alpha notes.txt').output).toBe('beta');
    expect(run('grep -i ALPHA notes.txt /var/log/app.log').output).toBe(
      'notes.txt:alpha\nnotes.txt:alpha beta',
    );
    expect(run('grep "(" notes.txt').output).toContain('invalid pattern');
    expect(run('grep').output).toContain('usage');
    expect(run('cat /var/log/app.log | sort | uniq -c | sort -rn | head -n 1').output).toBe(
      '      3 b',
    );
    expect(run('cat /var/log/app.log | sort -r | uniq').output).toBe('b\na');
    expect(run('tail -2 /var/log/app.log').output).toBe('b\nb');
    expect(run('cat notes.txt | grep beta | wc -l').output).toBe('2');
    expect(run('cat notes.txt | | wc').output).toContain('syntax error');
    expect(run('echo "a|b" | grep a').output).toBe('a|b');
  });

  it('runs scripted commands whose output depends on effects', () => {
    const run = shell();
    expect(run('status').output).toBe('up');
    const stopped = run('stop');
    expect(stopped.output).toBe('stopped');
    expect(stopped.state.effects).toEqual(['stopped']);
    expect(run('status').output).toBe('down');
    expect(run('stop').output).toBe('already stopped');
  });
});

describe('practice range', () => {
  const range = () => new MockRangeConnector({ delay: 0 });
  const start = (r: MockRangeConnector, scenario: string) =>
    r.startLab({ scenario, tenant: 't', user: 'u', minutes: 30 });

  it('offers scenarios that make valid lab specs', async () => {
    const r = range();
    const list = await r.listScenarios();
    expect(list.map((s) => s.id)).toEqual(['web-recon', 'ssh-triage', 'contain-miner']);
    for (const s of list) {
      const spec = labSpecFrom(r.id, await r.getScenario(s.id));
      expect(labSpecErrors(spec)).toEqual([]);
    }
    await expect(r.getScenario('nope')).rejects.toThrow('Unknown scenario');
  });

  it('can be solved: every flag is found by commands in its own lab', async () => {
    const r = range();
    const solutions: Record<string, [string, string][]> = {
      'web-recon': [
        ['nmap web01', '5432'],
        ['curl web01/robots.txt', '/backup-2024/'],
        ['curl web01/backup-2024/notes.txt', 'FLAG{r0b0ts_are_not_a_lock}'],
        ['curl -s http://10.10.0.5/backup-2024/shop.sql', 'Winter2024!'],
      ],
      'ssh-triage': [
        ["grep 'Failed password' /var/log/auth.log | grep -c 203.0.113.45", '24'],
        ['grep Accepted /var/log/auth.log | grep -v deploy', 'for backup from 203.0.113.45'],
        ['cat /home/backup/.bash_history', '/tmp/.cache/u.sh'],
        ['cat /tmp/.cache/u.sh', 'FLAG{f0ll0w_the_b4sh_h1story}'],
      ],
      'contain-miner': [
        ['ps aux', '4242 98.7'],
        ['ss -tp', '198.51.100.23:3333'],
        ['ls /etc/cron.d', 'sysupdate'],
        ['grep FLAG /etc/cron.d/sysupdate', 'FLAG{cr0n_brings_1t_back}'],
      ],
    };
    for (const scenario of PRACTICE_SCENARIOS) {
      const lab = await start(r, scenario.id);
      expect(lab).toMatchObject({ state: 'running', access: { kind: 'terminal' } });
      for (const [command, expected] of solutions[scenario.id]!) {
        expect(await r.exec(lab.id, command)).toContain(expected);
      }
      const spec = await r.getScenario(scenario.id);
      for (const o of scenario.objectives.filter((x) => x.flag)) {
        const check = spec.objectives.find((x) => x.id === o.id)!.check;
        expect(flagMatches(check, o.flag)).toBe(true);
        expect(await r.check(lab.id, o.id, ` ${o.flag!.toUpperCase()} `)).toEqual({
          correct: true,
        });
      }
    }
  });

  it('checks objectives from what the learner did on the machine', async () => {
    const r = range();
    const lab = await start(r, 'contain-miner');
    expect(await r.check(lab.id, 'kill', undefined)).toEqual({ correct: false });
    expect(await r.exec(lab.id, 'kill 980')).toContain('Refused');
    expect(await r.exec(lab.id, 'kill -9 4242')).toBe('');
    expect(await r.exec(lab.id, 'ps aux')).not.toContain('4242');
    expect(await r.exec(lab.id, 'ss -tp')).not.toContain('3333');
    expect(await r.check(lab.id, 'kill')).toEqual({ correct: true });
    expect(await r.exec(lab.id, 'iptables -A OUTPUT -d 198.51.100.23 -j DROP')).toBe('');
    expect(await r.exec(lab.id, 'iptables -L -n')).toContain('DROP');
    expect(await r.check(lab.id, 'block')).toEqual({ correct: true });
    expect(await r.exec(lab.id, 'clear')).toBe('\u001bc');
    await expect(r.check(lab.id, 'nope')).rejects.toThrow('Unknown objective');

    await r.stopLab(lab.id);
    expect((await r.status(lab.id)).state).toBe('stopped');
    await expect(r.exec(lab.id, 'ls')).rejects.toThrow('not running');
    expect((await r.status('unknown')).state).toBe('gone');
  });

  it('takes time to provision when asked to', async () => {
    vi.useFakeTimers();
    try {
      const r = new MockRangeConnector({ delay: 500 });
      let done = false;
      const pending = start(r, 'web-recon').then(() => (done = true));
      await vi.advanceTimersByTimeAsync(400);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(200);
      await pending;
      expect(done).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('HTTP range connector', () => {
  function fake(responses: Record<string, [number, unknown]>) {
    const calls: { url: string; method: string; body?: unknown }[] = [];
    const fetchFn = (async (url: string, init: RequestInit) => {
      const method = init.method ?? 'GET';
      calls.push({ url, method, ...(init.body ? { body: JSON.parse(String(init.body)) } : {}) });
      const [status, body] = responses[`${method} ${url}`] ?? [404, { error: 'Not found' }];
      const text = typeof body === 'string' ? body : body === undefined ? '' : JSON.stringify(body);
      return new Response(text || null, { status });
    }) as unknown as typeof fetch;
    return { calls, fetchFn };
  }
  const base = 'https://range.example/api';
  const session = {
    id: 's 1',
    scenario: 'x',
    state: 'running',
    access: { kind: 'url', url: base },
  };

  it('maps every call to the JSON contract', async () => {
    const { calls, fetchFn } = fake({
      [`GET ${base}/scenarios`]: [200, [{ id: 'x' }]],
      [`GET ${base}/scenarios/x`]: [200, { id: 'x', objectives: [] }],
      [`POST ${base}/labs`]: [201, session],
      [`GET ${base}/labs/s%201`]: [200, session],
      [`POST ${base}/labs/s%201/exec`]: [200, { output: 'root' }],
      [`POST ${base}/labs/s%201/objectives/o1/check`]: [200, { correct: true }],
      [`DELETE ${base}/labs/s%201`]: [204, undefined],
    });
    const r = new HttpRangeConnector({ id: 'r1', name: 'Range', url: `${base}/` }, fetchFn);
    expect(await r.listScenarios()).toEqual([{ id: 'x' }]);
    expect(await r.getScenario('x')).toEqual({ id: 'x', objectives: [] });
    const request = { scenario: 'x', tenant: 't', user: 'u', minutes: 30 };
    expect(await r.startLab(request)).toEqual(session);
    expect(await r.status('s 1')).toEqual(session);
    expect(await r.exec('s 1', 'id')).toBe('root');
    expect(await r.check('s 1', 'o1')).toEqual({ correct: true });
    await r.check('s 1', 'o1', 'flag');
    await r.stopLab('s 1');
    expect(calls.map((c) => `${c.method} ${c.url.slice(base.length)}`)).toEqual([
      'GET /scenarios',
      'GET /scenarios/x',
      'POST /labs',
      'GET /labs/s%201',
      'POST /labs/s%201/exec',
      'POST /labs/s%201/objectives/o1/check',
      'POST /labs/s%201/objectives/o1/check',
      'DELETE /labs/s%201',
    ]);
    expect(calls[2]!.body).toEqual(request);
    expect(calls[5]!.body).toEqual({});
    expect(calls[6]!.body).toEqual({ answer: 'flag' });
  });

  it('reports errors from the range', async () => {
    const { fetchFn } = fake({
      [`GET ${base}/scenarios`]: [500, { error: 'Range is down' }],
      [`GET ${base}/scenarios/x`]: [200, '<html>'],
      [`POST ${base}/labs`]: [502, '<html>Bad gateway</html>'],
    });
    const r = new HttpRangeConnector({ id: 'r1', name: 'Range', url: base }, fetchFn);
    await expect(r.listScenarios()).rejects.toThrow('Range is down');
    await expect(r.getScenario('x')).rejects.toThrow('not JSON');
    const failed = r.startLab({ scenario: 'x', tenant: 't', user: 'u', minutes: 5 });
    await expect(failed).rejects.toBeInstanceOf(RangeRequestError);
    await expect(failed).rejects.toThrow('The range answered 502');
    // A lab the range no longer knows is gone
    expect((await r.status('old')).state).toBe('gone');
    const { fetchFn: down } = fake({ [`GET ${base}/labs/x`]: [500, { error: 'boom' }] });
    await expect(
      new HttpRangeConnector({ id: 'r', name: 'R', url: base }, down).status('x'),
    ).rejects.toThrow('boom');
  });
});
