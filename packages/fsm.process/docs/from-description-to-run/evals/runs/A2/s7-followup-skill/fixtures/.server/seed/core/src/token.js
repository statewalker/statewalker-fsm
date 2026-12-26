/** Whether a token whose expiry is `expiresAt` (epoch milliseconds) has expired at `now`. */
export function isExpired(expiresAt, now) {
  if (!Number.isFinite(expiresAt)) return true;
  return now > expiresAt;
}
