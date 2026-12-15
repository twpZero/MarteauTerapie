import * as Y from 'yjs';
import type { Sealed, SyncRoom } from '@/core';

/** A sync room stored in a Yjs map: id -> sealed event. Entries are never changed. */
export class YjsRoom implements SyncRoom {
  private readonly map: Y.Map<Sealed>;

  constructor(readonly doc: Y.Doc = new Y.Doc()) {
    this.map = doc.getMap<Sealed>('events');
  }

  ids(): string[] {
    return [...this.map.keys()];
  }

  has(id: string): boolean {
    return this.map.has(id);
  }

  get(id: string): Sealed | undefined {
    return this.map.get(id);
  }

  put(entries: Record<string, Sealed>): void {
    this.doc.transact(() => {
      for (const [id, sealed] of Object.entries(entries)) {
        if (!this.map.has(id)) this.map.set(id, sealed);
      }
    });
  }

  observe(listener: (ids: string[]) => void): () => void {
    const handler = (event: Y.YMapEvent<Sealed>) => {
      const ids = [...event.changes.keys]
        .filter(([, change]) => change.action === 'add')
        .map(([id]) => id);
      if (ids.length) listener(ids);
    };
    this.map.observe(handler);
    return () => this.map.unobserve(handler);
  }
}
