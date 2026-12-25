// A token cache: put(token, user, ttlMs), get(token), revoke(token).
const entries = new Map();
const revoked = new Set();

function put(token, user, ttlMs = 60000, now = Date.now()) {
  entries.set(token, { user, expires: now + ttlMs });
}

function get(token, now = Date.now()) {
  const e = entries.get(token);
  if (!e) return undefined;
  if (e.expires <= now) { entries.delete(token); return undefined; }
  return e.user;
}

function revoke(token) {
  revoked.add(token);
}

function clear() { entries.clear(); revoked.clear(); }

module.exports = { put, get, revoke, clear };
