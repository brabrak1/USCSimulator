// Guest identities and the reconnect credentials that prove them.
// A guest id is random. The credential (token) the server issues is
//   g1.<guest id>.<HMAC-SHA256 of "g1.<guest id>" with the server's secret>
// so only this server can make one, and it can check one without storing
// anything. A browser that knows a guest id but not its token cannot claim
// that guest. Tokens are never written to the log.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const PREFIX = 'g1';

export function createIdentity(secret = null) {
  const key = secret ? Buffer.from(secret, 'utf8') : randomBytes(32);
  const sign = (guest) => createHmac('sha256', key).update(`${PREFIX}.${guest}`).digest('base64url');
  return {
    // A new guest: { guest, token }
    issue() {
      const guest = randomBytes(16).toString('base64url');
      return { guest, token: `${PREFIX}.${guest}.${sign(guest)}` };
    },
    // The guest id a token proves, or null
    verify(token) {
      if (typeof token !== 'string') return null;
      const parts = token.split('.');
      if (parts.length !== 3 || parts[0] !== PREFIX || !/^[A-Za-z0-9_-]{16,64}$/.test(parts[1])) return null;
      const expected = Buffer.from(sign(parts[1])), given = Buffer.from(parts[2]);
      return expected.length === given.length && timingSafeEqual(expected, given) ? parts[1] : null;
    },
    // What others may know a guest by: the same on every visit (while the secret stays the same), and nothing can be
    // worked out from it, neither the guest id nor the credential
    publicId: (guest) => createHmac('sha256', key).update(`public.${guest}`).digest('base64url').slice(0, 12),
    // A short, harmless label for the log (never the token)
    label: (guest) => `guest:${String(guest).slice(0, 6)}`,
  };
}

// A random seed for a new appearance
export const randomSeed = () => `p-${randomBytes(9).toString('base64url')}`;
