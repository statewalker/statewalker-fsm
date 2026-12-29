// The words of the house: its times, and short questions about one member or one meeting.
//
// Shared facts.
// Written by Assembly alone (what the outside said; `n` is the number of the event that said it):
//   said-members   member -> { joined, joinedAt, email, left, fee, returned, coming, room: [[n, isIn]] }
//   said-meeting   "g" -> { meeting, date }
//   said-sessions  "1" | "2" -> { open, close }          the meetings the chair opened
//   said-motions   motion -> { sent, at, by, text, ..., matters: [{ n, at, type, by, text }] }
//   said-proxies   giver -> { matters: [{ n, at, type: "given" | "back", to }] }
//   said-votes     "v<n>" -> { motion, open, session, close, byMeeting }
//   said-ballots   "b<n>" -> { n, motion, by, for, choice }
//   said-minutes   "1" | "2" -> { corrections: [{ n, text }], signed: { n, at } }
//   said-tasks     motion -> { done }
// Decided by the children:
//   motions (Motion)  proxies (Proxy)  votes, results (Vote)  ballots (Ballot)  assembly (Meeting, Minutes)  tasks (Task)

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
type Any = any;

export const DAY = 24 * 3600e3;
export const inviteTime = (date: number) => date - 21 * DAY;
export const reminderTime = (date: number) => date - 7 * DAY;
export const motionDeadline = (date: number) => date - 28 * DAY;
export const changeDeadline = (date: number) => date - 15 * DAY;
export const secondDate = (date: number) => date + 14 * DAY;
export const proxyDeadline = (date: number) => date - 2 * DAY;

export const isMember = (m: Any, n = Number.MAX_VALUE) => !!m?.joined && m.joined <= n && !(m.left <= n);
export const members = (all: Record<string, Any>) => Object.keys(all).filter((id) => isMember(all[id]));

/** Has a vote at the moment of event n: a member, paid, and joined before the invitation went out. */
export const hasVote = (m: Any, n: number, date: number) =>
  isMember(m, n) && m.fee <= n && m.joinedAt <= inviteTime(date);
export const inRoom = (m: Any, n: number) =>
  isMember(m, n) && ([...(m.room ?? [])].reverse().find(([k]) => k < n)?.[1] ?? false);

export const sessionAt = (sessions: Record<string, Any>, n: number) =>
  Object.keys(sessions).find((i) => sessions[i].open < n && !(sessions[i].close < n));
/** Has arrived, at any time since the meeting before: then their proxy is of no use. */
export const cameAt = (m: Any, sessions: Record<string, Any>, n: number) => {
  const since = Math.max(0, ...Object.values(sessions).map((s: Any) => (s.close < n ? s.close : 0)));
  return (m?.room ?? []).some(([k, isIn]: Any) => isIn && k > since && k < n);
};

/** Who is there, against all who have a vote. */
export function quorum(all: Record<string, Any>, proxies: Record<string, Any>, sessions: Record<string, Any>, n: number, date: number) {
  const voters = Object.keys(all).filter((id) => hasVote(all[id], n, date));
  const there = voters.filter((id) => {
    if (inRoom(all[id], n)) return true;
    const holder = proxies[id]?.to;
    return !!holder && !cameAt(all[id], sessions, n) && inRoom(all[holder], n);
  });
  return there.length > 0 && there.length * 3 >= voters.length;
}
