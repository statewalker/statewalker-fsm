// A cache of validated tokens, so a request does not re-validate a token it saw recently.
export class TokenCache {
  constructor({ ttlMs = 60_000, now = () => Date.now() } = {}) {
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = new Map();
    this.revoked = new Set();
  }
  put(token, claims) {
    this.entries.set(token, { claims, at: this.now() });
  }
  /** The cached claims of a token, or undefined when absent or expired. */
  get(token) {
    const e = this.entries.get(token);
    if (!e) return undefined;
    if (this.now() - e.at > this.ttlMs) {
      this.entries.delete(token);
      return undefined;
    }
    return e.claims;
  }
  revoke(token) {
    this.revoked.add(token);
  }
}
