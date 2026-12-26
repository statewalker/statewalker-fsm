/** The session of an id in a Map of sessions `{ user, expiresAt }`, or undefined. */
export function findSession(sessions, id, now) {
  if (!id) return undefined;
  return sessions.get(id);
}
