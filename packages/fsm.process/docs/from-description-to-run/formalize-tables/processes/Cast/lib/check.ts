// Cast's check of the roles (code: it reads the file and lists its problems); the chart's tables decide on them.

const text = (v: unknown): string => (typeof v === "string" ? v : "");
export const json = (v: unknown): any => {
  const t = text(v).trim();
  if (!t) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const norm = (s: unknown) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
export const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
export const brief = (problems: string[]) =>
  problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems;

// Questions every analysis may ask: { id, about, source?, question, options?, default? }, ids unique.
// fz8 (small fixes): a refusal names each missing key, and a key written in about's place (fz4-fz7: from, items).
export function questionProblems(qs: unknown): string[] {
  if (qs === undefined) return ["questions is missing: give [] when nothing is open"];
  if (!Array.isArray(qs)) return ["questions is not a list"];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const q of qs) {
    const missing = ["id", "about", "question"].filter((k) => !norm(q?.[k]));
    const instead = ["from", "items", "item", "refs", "ids"].filter((k) => q?.[k] !== undefined);
    if (missing.length)
      problems.push(
        `question ${norm(q?.id) || JSON.stringify(q).slice(0, 60)} has no ${missing.join(", ")}${missing.includes("about") && instead.length ? ` (it gives ${instead.join(", ")}: the key is "about", the item, state, role or system id it concerns)` : ""}: each question is { "id", "about", "source", "question", "options", "default" }`,
      );
    if (seen.has(String(q?.id))) problems.push(`question id ${q?.id} is used twice`);
    seen.add(String(q?.id));
    if (q?.options !== undefined && !Array.isArray(q.options))
      problems.push(`question ${q?.id}'s options is not a list`);
  }
  return problems;
}
const itemsOf = (inv: any, kind: string) =>
  list(inv?.items)
    .filter((i) => i?.kind === kind)
    .map((i) => String(i.id));
const itemIds = (inv: any) => new Set(list(inv?.items).map((i) => String(i?.id)));

export function castProblems(cast: any, inv: any): string[] {
  if (!cast || !Array.isArray(cast.roles))
    return ["model/cast.json is not { roles: [...], questions: [...] }"];
  const problems: string[] = [];
  const roles = list(cast.roles);
  for (const r of roles) {
    if (!norm(r?.name)) problems.push("a role has no name");
    if (!["person", "agent", "service"].includes(r?.kind))
      problems.push(`role ${r?.name} has kind "${r?.kind}", not person, agent or service`);
    if (!Array.isArray(r?.from)) problems.push(`role ${r?.name} has no from list`);
  }
  for (const id of itemsOf(inv, "actor"))
    if (!roles.some((r) => list(r?.from).map(String).includes(id)))
      problems.push(`actor item ${id} belongs to no role`);
  const starts = roles.filter((r) => r?.starts === true);
  if (starts.length !== 1)
    problems.push(
      `${starts.length} roles start the run (${starts.map((r) => r.name).join(", ") || "none"}): mark exactly one starts: true`,
    );
  return [...problems, ...questionProblems(cast.questions)];
}
