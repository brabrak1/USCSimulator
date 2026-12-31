// How many different players there have ever been. Each browser has a random
// id of its own (src/net/identity.js) with nothing about the person in it.
// Only the id's SHA-256 hash is kept, one line per player in players.txt with
// the day they first played ("<64 hex characters> 2026-12-31"), in the DATA
// folder: on Fly.io the volume, which outlives restarts and deploys. The id
// itself, addresses and names are never kept here.
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ID = /^[0-9a-f]{32}$/;
const LINE = /^[0-9a-f]{64} /;
const MOST = 1_000_000; // more than this is somebody making ids up
const SHORT = 32; // characters of each hash held in memory (128 bits: no two players are ever confused)
const NEWLINE = 10;

// dir: the folder for players.txt, or null to count in memory only. A folder that cannot be read or written is
// logged and the count goes on in memory: it never stops the game.
export function createVisitors(dir = null, { log = () => {}, most = MOST } = {}) {
  const file = dir ? path.join(dir, 'players.txt') : null;
  const seen = new Set();
  let torn = false; // the file stops in the middle of a line (the machine died while writing)
  if (file) {
    try {
      mkdirSync(dir, { recursive: true });
      const bytes = readFileSync(file); // read line by line as bytes, so a full list stays small in memory
      for (let start = 0; start < bytes.length && seen.size < most;) {
        let end = bytes.indexOf(NEWLINE, start);
        if (end < 0) end = bytes.length;
        if (LINE.test(bytes.toString('latin1', start, Math.min(end, start + 65)))) seen.add(bytes.toString('latin1', start, start + SHORT));
        start = end + 1;
      }
      torn = bytes.length > 0 && bytes.at(-1) !== NEWLINE;
    } catch (error) {
      if (error.code !== 'ENOENT') log(`ERROR: the saved players could not be read (${error.message}); counting goes on without them`);
    }
  }
  return {
    get count() { return seen.size; },
    // What is kept of a browser's id: its hash, or null for anything that is not exactly an id
    hash: (id) => (typeof id === 'string' && ID.test(id) ? createHash('sha256').update(id).digest('hex') : null),
    // Someone (a hash) has started playing. -> true if they never had before
    saw(hash) {
      const key = hash?.slice(0, SHORT);
      if (!key || seen.has(key) || seen.size >= most) return false;
      seen.add(key);
      if (file) {
        try {
          appendFileSync(file, `${torn ? '\n' : ''}${hash} ${new Date().toISOString().slice(0, 10)}\n`);
          torn = false;
        } catch (error) { log(`ERROR: a new player could not be saved (${error.message})`); }
      }
      return true;
    },
  };
}
