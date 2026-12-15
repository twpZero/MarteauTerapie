import { compare, evaluate } from '../expr';
import { getPath } from '../events/path';
import type { DomainEvent, EventDraft } from '../events/types';
import type { StateView } from '../projection/types';
import { resolveTemplates } from './template';
import type { ConditionLeaf, Rule } from './types';

/** Named query over projections, usable in rule conditions. */
export type Query = (state: StateView, args: Record<string, unknown>) => unknown;

export interface RuleOutput {
  rule: Rule;
  drafts: EventDraft[];
}

export class RulesEngine {
  private readonly rules = new Map<string, Rule>();
  private readonly queries = new Map<string, Query>();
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
    return errors;
  }

  /** Run all matching rules for an event. Deterministic for a given state. */
  evaluate(event: DomainEvent, state: StateView): RuleOutput[] {
    const outputs: RuleOutput[] = [];
    const scope = { event };
    for (const rule of this.rules.values()) {
      if (rule.enabled === false || !matches(rule.when, event)) continue;
      const key = `${rule.id}|${rule.onceKey ? resolveTemplates(rule.onceKey, scope) : event.id}`;
      if (this.fired.has(key)) continue;
      if (rule.if && !evaluate(rule.if, (leaf) => this.leaf(leaf, event, state))) continue;
      this.fired.add(key);
      outputs.push({
        rule,
        drafts: rule.then.map((spec) => {
          const s = resolveTemplates(spec, scope);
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
        }),
      });
    }
    return outputs;
  }

  private leaf(leaf: ConditionLeaf, event: DomainEvent, state: StateView): boolean {
    if ('fact' in leaf) return compare(getPath(event, leaf.fact), leaf);
    const query = this.queries.get(leaf.query);
    if (!query) return false;
    const args = resolveTemplates(leaf.args ?? {}, { event });
    return compare(query(state, args), leaf);
  }
}

export function matches(pattern: Record<string, unknown>, event: DomainEvent): boolean {
  return Object.entries(pattern).every(([path, expected]) => {
    const actual = getPath(event, path);
    return Array.isArray(expected) ? expected.includes(actual) : actual === expected;
  });
}
