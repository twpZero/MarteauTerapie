import { compare, evaluate } from '../expr';
import { getPath } from '../events/path';
import type { DomainEvent, EventDraft } from '../events/types';
import type { StateView } from '../projection/types';
import { resolveTemplates } from './template';
import type { ConditionLeaf, EmitSpec, Rule } from './types';

/** Named query over projections, usable in rule conditions. */
export type Query = (state: StateView, args: Record<string, unknown>) => unknown;

/**
 * Rules that live in state (authored as events, e.g. by an organisation), read at each
 * evaluation. Replay stays deterministic: a rule applies from the event that defined it.
 */
export type RuleSource = (state: StateView) => readonly Rule[];

export interface RuleOutput {
  rule: Rule;
  drafts: EventDraft[];
}

export class RulesEngine {
  private readonly rules = new Map<string, Rule>();
  private readonly queries = new Map<string, Query>();
  private readonly sources: RuleSource[] = [];
  private fired = new Set<string>();

  addRule(rule: Rule): void {
    this.rules.set(rule.id, rule);
  }

  removeRule(id: string): void {
    this.rules.delete(id);
  }

  addQuery(name: string, query: Query): void {
    if (this.queries.has(name)) throw new Error(`Query already registered: ${name}`);
    this.queries.set(name, query);
  }

  addSource(source: RuleSource): void {
    this.sources.push(source);
  }

  /** Static rules, then rules read from state. */
  active(state: StateView): Rule[] {
    return [...this.rules.values(), ...this.sources.flatMap((source) => source(state))];
  }

  /** Run a named query (undefined when unknown). */
  query(name: string, state: StateView, args: Record<string, unknown> = {}): unknown {
    return this.queries.get(name)?.(state, args);
  }

  list(): Rule[] {
    return [...this.rules.values()];
  }

  /** Forget which rules fired (before a full replay). */
  reset(): void {
    this.fired = new Set();
  }

  /** Validate a rule before saving it (unknown queries, empty outputs). */
  validate(rule: Rule): string[] {
    const errors: string[] = [];
    if (!rule.id) errors.push('Rule needs an id');
    if (Object.keys(rule.when).length === 0) errors.push('Rule needs a "when" pattern');
    if (rule.then.length === 0) errors.push('Rule must emit at least one event');
    const visit = (c: unknown): void => {
      if (!c || typeof c !== 'object') return;
      if ('query' in c && !this.queries.has((c as { query: string }).query)) {
        errors.push(`Unknown query: ${(c as { query: string }).query}`);
      }
      Object.values(c).forEach((v) => (Array.isArray(v) ? v.forEach(visit) : visit(v)));
    };
    visit(rule.if);
    if (rule.forEach && !this.queries.has(rule.forEach.query)) {
      errors.push(`Unknown query: ${rule.forEach.query}`);
    }
    return errors;
  }

  /** Run all matching rules for an event. Deterministic for a given state. */
  evaluate(event: DomainEvent, state: StateView): RuleOutput[] {
    const outputs: RuleOutput[] = [];
    for (const rule of this.active(state)) {
      if (rule.enabled === false || !matches(rule.when, event)) continue;
      const drafts = this.items(rule, event, state).flatMap((scope) => {
        const key = `${rule.id}|${rule.onceKey ? resolveTemplates(rule.onceKey, scope) : event.id}${
          rule.forEach && !rule.onceKey ? `|${JSON.stringify(scope.item)}` : ''
        }`;
        if (this.fired.has(key)) return [];
        if (rule.if && !evaluate(rule.if, (leaf) => this.leaf(leaf, scope, state))) return [];
        this.fired.add(key);
        return rule.then.map((spec) => draftOf(resolveTemplates(spec, scope), rule, event));
      });
      if (drafts.length > 0) outputs.push({ rule, drafts });
    }
    return outputs;
  }

  private items(rule: Rule, event: DomainEvent, state: StateView): Scope[] {
    if (!rule.forEach) return [{ event }];
    const query = this.queries.get(rule.forEach.query);
    const list = query?.(state, resolveTemplates(rule.forEach.args ?? {}, { event }));
    return Array.isArray(list) ? list.map((item: unknown) => ({ event, item })) : [];
  }

  private leaf(leaf: ConditionLeaf, scope: Scope, state: StateView): boolean {
    if ('fact' in leaf) return compare(getPath(scope.event, leaf.fact), leaf);
    const query = this.queries.get(leaf.query);
    if (!query) return false;
    return compare(query(state, resolveTemplates(leaf.args ?? {}, scope)), leaf);
  }
}

type Scope = { event: DomainEvent; item?: unknown };

function draftOf(s: EmitSpec, rule: Rule, event: DomainEvent): EventDraft {
  return {
    type: s.type,
    ...(s.verb ? { verb: s.verb } : {}),
    actor: s.actor ?? event.actor,
    object: s.object,
    ...(s.result ? { result: s.result } : {}),
    payload: s.payload ?? {},
    context: {
      tenant: event.context.tenant,
      scope: s.scope ?? event.context.scope,
      causedBy: event.id,
      source: 'rule',
      rule: rule.id,
    },
  };
}

export function matches(pattern: Record<string, unknown>, event: DomainEvent): boolean {
  return Object.entries(pattern).every(([path, expected]) => {
    const actual = getPath(event, path);
    return Array.isArray(expected) ? expected.includes(actual) : actual === expected;
  });
}
