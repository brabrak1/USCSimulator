// The players this browser has muted (their chat is not shown) or blocked
// (they are not there at all: the server sends nothing of them), kept in
// localStorage so that it holds on later visits. Each is known by the pid the
// server gives out for them (protocol.js add), which is the same every visit.
// storage: anything with getItem / setItem (a stand-in in the checks).
import { NET } from './settings.js';
const KEY = 'uscsim.people.v1';
const browserStorage = () => { try { return globalThis.localStorage; } catch { return null; } };

export function createPeople(storage = browserStorage()) {
  const people = new Map(); // pid -> { kind: 'muted' | 'blocked', name }
  try {
    for (const [pid, kind, name] of JSON.parse(storage?.getItem(KEY) ?? '[]')) if (typeof pid === 'string' && ['muted', 'blocked'].includes(kind)) people.set(pid, { kind, name: String(name) });
  } catch { /* unreadable or blocked storage: nobody yet */ }
  const save = () => { try { storage?.setItem(KEY, JSON.stringify([...people].map(([pid, p]) => [pid, p.kind, p.name]))); } catch { /* kept for this visit only */ } };
  return {
    kind: (pid) => people.get(pid)?.kind ?? null,
    // kind: 'muted', 'blocked', or null to undo
    set(pid, kind, name = '') {
      people.delete(pid);
      if (kind) people.set(pid, { kind, name });
      while (people.size > NET.blocks) people.delete(people.keys().next().value);
      save();
    },
    get blocked() { return [...people].filter(([, p]) => p.kind === 'blocked').map(([pid]) => pid); },
    get list() { return [...people].map(([pid, p]) => ({ pid, ...p })).reverse(); }, // newest first
  };
}
