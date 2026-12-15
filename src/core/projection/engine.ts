import type { DomainEvent } from '../events/types';
import type { Requirement } from '../unlock/graph';
import type { AnyProjection, ProgressFn, StateView, Subject } from './types';

export class ProjectionEngine implements StateView {
  private readonly projections = new Map<string, AnyProjection>();
  private states = new Map<string, unknown>();
  private readonly resolvers = new Map<string, ProgressFn>();

  registerProgress(kind: string, fn: ProgressFn): void {
    if (this.resolvers.has(kind)) throw new Error(`Requirement kind already registered: ${kind}`);
    this.resolvers.set(kind, fn);
  }

  progress(req: Requirement, subject: Subject): number | boolean {
    return this.resolvers.get(req.kind)?.(this, subject, req) ?? false;
  }

  progressKinds(): Map<string, ProgressFn> {
    return new Map(this.resolvers);
  }

  register(projection: AnyProjection): void {
    if (this.projections.has(projection.name)) {
      throw new Error(`Projection already registered: ${projection.name}`);
    }
    this.projections.set(projection.name, projection);
    this.states.set(projection.name, projection.initial());
  }

  apply(event: DomainEvent): void {
    for (const [name, p] of this.projections) {
      this.states.set(name, p.apply(this.states.get(name), event));
    }
  }

  reset(): void {
    this.states = new Map([...this.projections].map(([n, p]) => [n, p.initial()]));
  }

  get<S>(name: string): S {
    if (!this.projections.has(name)) throw new Error(`Unknown projection: ${name}`);
    return this.states.get(name) as S;
  }

  names(): string[] {
    return [...this.projections.keys()];
  }

  definitions(): AnyProjection[] {
    return [...this.projections.values()];
  }
}

/** Replay events into fresh projection states (time travel, audit, tests). */
export function replay(
  projections: AnyProjection[],
  events: DomainEvent[],
  until?: (e: DomainEvent) => boolean,
  resolvers: Map<string, ProgressFn> = new Map(),
): StateView {
  const engine = new ProjectionEngine();
  projections.forEach((p) => engine.register(p));
  resolvers.forEach((fn, kind) => engine.registerProgress(kind, fn));
  for (const e of events) {
    if (until?.(e)) break;
    engine.apply(e);
  }
  return engine;
}
