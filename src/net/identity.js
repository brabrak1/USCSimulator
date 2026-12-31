// The guest identity kept in this browser: the reconnect credential the
// server issued, the display name, and the player's appearance ({ v, record },
// as the server last confirmed it). Kept in localStorage, so the same browser
// is the same guest with the same look on every visit. Nothing here is sent
// anywhere except to the multiplayer server, in hello.
// Also a random id for this browser, only for counting how many different
// players there have ever been (server/visitors.mjs keeps just its hash).
// storage: anything with getItem / setItem (localStorage; a stand-in in the checks).
const KEY = 'uscsim.guest.v1';
const ID_KEY = 'uscsim.browser.v1';
const ID = /^[0-9a-f]{32}$/;

// With storage blocked, even looking at localStorage throws
const browserStorage = () => { try { return globalThis.localStorage; } catch { return null; } };

export function createGuestStore(storage = browserStorage()) {
  const read = () => {
    try {
      const value = JSON.parse(storage?.getItem(KEY) ?? 'null');
      return value && typeof value === 'object' && value.v === 1 ? value : { v: 1 };
    } catch { return { v: 1 }; } // unreadable or blocked (a private window): start afresh
  };
  let current = read();
  let id = null;
  function browserId() {
    if (id) return id; // the same for the whole visit, even when it cannot be saved
    try { id = storage?.getItem(ID_KEY) ?? null; } catch { id = null; }
    if (!ID.test(id ?? '')) {
      id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
      try { storage?.setItem(ID_KEY, id); } catch { /* storage full or blocked: kept for this visit only */ }
    }
    return id;
  }
  return {
    get token() { return current.token ?? null; },
    get name() { return current.name ?? ''; },
    get browserId() { return browserId(); },
    get appearance() { return current.ap ?? null; },
    // patch: { token?, name?, ap? }
    save(patch) {
      current = { ...current, ...patch, v: 1, savedAt: Date.now() };
      try { storage?.setItem(KEY, JSON.stringify(current)); } catch { /* storage full or blocked: kept for this visit only */ }
    },
    forget() { current = { v: 1 }; try { storage?.removeItem(KEY); } catch { /* nothing to do */ } },
  };
}
