// The guest identity kept in this browser: the reconnect credential the
// server issued, the display name, and the player's appearance ({ v, record },
// as the server last confirmed it). Kept in localStorage, so the same browser
// is the same guest with the same look on every visit. Nothing here is sent
// anywhere except to the multiplayer server, in hello.
// storage: anything with getItem / setItem (localStorage; a stand-in in the checks).
const KEY = 'uscsim.guest.v1';

export function createGuestStore(storage = globalThis.localStorage) {
  const read = () => {
    try {
      const value = JSON.parse(storage?.getItem(KEY) ?? 'null');
      return value && typeof value === 'object' && value.v === 1 ? value : { v: 1 };
    } catch { return { v: 1 }; } // unreadable or blocked (a private window): start afresh
  };
  let current = read();
  return {
    get token() { return current.token ?? null; },
    get name() { return current.name ?? ''; },
    get appearance() { return current.ap ?? null; },
    // patch: { token?, name?, ap? }
    save(patch) {
      current = { ...current, ...patch, v: 1, savedAt: Date.now() };
      try { storage?.setItem(KEY, JSON.stringify(current)); } catch { /* storage full or blocked: kept for this visit only */ }
    },
    forget() { current = { v: 1 }; try { storage?.removeItem(KEY); } catch { /* nothing to do */ } },
  };
}
