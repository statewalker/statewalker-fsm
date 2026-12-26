const passwords = new Map();
const sessions = new Map(); // cookie -> the user and the password version it was opened with

export const setPassword = (user, password) => passwords.set(user, { password, version: (passwords.get(user)?.version ?? 0) + 1 });

/** Opens a session. The browser sends the cookie of its last session, if it has one. */
export function login(user, password, cookie) {
  const known = passwords.get(user);
  const last = sessions.get(cookie);
  if (last && last.version !== known?.version) throw new Error("session no longer valid");
  if (known?.password !== password) throw new Error("wrong password");
  const opened = `${user}-${sessions.size + 1}`;
  sessions.set(opened, { user, version: known.version });
  return opened;
}
