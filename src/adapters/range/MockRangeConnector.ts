import { hashFlag } from '@/modules/catalog';
import {
  PRACTICE_RANGE,
  type CheckResult,
  type LabObjective,
  type LabSession,
  type RangeConnector,
  type Scenario,
  type ScenarioSummary,
  type StartRequest,
} from '@/modules/range';
import { PRACTICE_SCENARIOS, type PracticeScenario } from './scenarios';
import { initialShell, runCommand, type ShellState } from './shell';

interface Session {
  id: string;
  scenario: PracticeScenario;
  shell: ShellState;
  stopped: boolean;
}

export interface MockRangeOptions {
  /** Simulated provisioning time in ms (0 in tests). */
  delay?: number;
  scenarios?: PracticeScenario[];
  name?: string;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Salt of a practice flag: fixed, so the same scenario always gives the same spec. */
const saltOf = (scenario: string, objective: string) => `practice:${scenario}:${objective}`;

/**
 * The practice range: simulated machines in the browser, reached through a terminal.
 * Sessions live in memory, so they end when the page is closed.
 */
export class MockRangeConnector implements RangeConnector {
  readonly id = PRACTICE_RANGE;
  readonly name: string;
  private readonly delay: number;
  private readonly scenarios: Map<string, PracticeScenario>;
  private readonly sessions = new Map<string, Session>();

  constructor(options: MockRangeOptions = {}) {
    this.delay = options.delay ?? 800;
    this.name = options.name ?? 'Practice range';
    this.scenarios = new Map((options.scenarios ?? PRACTICE_SCENARIOS).map((s) => [s.id, s]));
  }

  async listScenarios(): Promise<ScenarioSummary[]> {
    return [...this.scenarios.values()].map(
      ({ id, title, summary, difficulty, minutes, tags }) => ({
        id,
        title,
        summary,
        difficulty,
        minutes,
        tags,
      }),
    );
  }

  async getScenario(id: string): Promise<Scenario> {
    const s = this.scenario(id);
    const objectives: LabObjective[] = s.objectives.map((o) => ({
      id: o.id,
      title: o.title,
      points: o.points,
      ...(o.hint ? { hint: o.hint } : {}),
      check:
        o.flag !== undefined
          ? {
              kind: 'flag',
              salt: saltOf(s.id, o.id),
              hash: hashFlag(o.flag, saltOf(s.id, o.id), false),
              caseSensitive: false,
            }
          : { kind: 'range' },
    }));
    const { title, summary, difficulty, minutes, tags, briefing } = s;
    return { id, title, summary, difficulty, minutes, tags, briefing, objectives };
  }

  async startLab(request: StartRequest): Promise<LabSession> {
    const scenario = this.scenario(request.scenario);
    if (this.delay) await wait(this.delay);
    const session: Session = {
      id: `practice-${crypto.randomUUID()}`,
      scenario,
      shell: initialShell(scenario.machine),
      stopped: false,
    };
    this.sessions.set(session.id, session);
    return this.view(session);
  }

  async status(id: string): Promise<LabSession> {
    const session = this.sessions.get(id);
    if (!session)
      return { id, scenario: '', state: 'gone', access: { kind: 'terminal', prompt: '' } };
    return this.view(session);
  }

  async exec(id: string, command: string): Promise<string> {
    const session = this.running(id);
    const result = runCommand(session.scenario.machine, session.shell, command);
    session.shell = result.state;
    return result.clear ? '\u001bc' : result.output;
  }

  async check(id: string, objectiveId: string, answer?: string): Promise<CheckResult> {
    const session = this.running(id);
    const o = session.scenario.objectives.find((x) => x.id === objectiveId);
    if (!o) throw new Error(`Unknown objective ${objectiveId}`);
    const correct = o.effect
      ? session.shell.effects.includes(o.effect)
      : answer !== undefined && answer.trim().toLowerCase() === o.flag?.toLowerCase();
    return { correct };
  }

  async stopLab(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) session.stopped = true;
  }

  private scenario(id: string): PracticeScenario {
    const s = this.scenarios.get(id);
    if (!s) throw new Error(`Unknown scenario ${id}`);
    return s;
  }

  private running(id: string): Session {
    const session = this.sessions.get(id);
    if (!session || session.stopped) throw new Error('This lab is not running');
    return session;
  }

  private view(session: Session): LabSession {
    const m = session.scenario.machine;
    return {
      id: session.id,
      scenario: session.scenario.id,
      state: session.stopped ? 'stopped' : 'running',
      access: {
        kind: 'terminal',
        prompt: `${m.user}@${m.hostname}`,
        ...(m.motd ? { motd: m.motd } : {}),
      },
    };
  }
}
