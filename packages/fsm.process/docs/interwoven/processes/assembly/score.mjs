// The key in code: what is compared with the reference, and what must hold in every case whatever the reference says.
const sorted = (l) => [...(l ?? [])].map(String).sort().join("+");
const ABOUT = [
  "motion-late",
  "motion-unsupported",
  "change-too-late",
  "motion-withdrawn",
  "motion-stands",
  "agenda-changed",
  "your-task",
  "task-overdue",
  "letter-accepted",
  "letter-refused",
  "letter-void",
];
// what touches a right or a decision; the rest are courtesies
const LIGHT = ["reminder", "minutes", "your-task", "task-overdue"];
const said = (d) =>
  `${Number(d?.yes)} yes, ${Number(d?.no)} no, ${Number(d?.abstain)} abstain: ${d?.passed ? "passed" : "failed"}`;
export function lines({ records }) {
  const out = [];
  for (const r of records) {
    const i = r.input;
    const add = (key, grave, more) => out.push({ key, at: r.at, grave, ...more });
    const about = (kind) => (ABOUT.includes(kind) ? ` about ${i.about}` : "");
    if (r.op === "mail.send")
      add(
        `mail ${i.kind} to ${i.to}${about(i.kind)}${i.kind === "second-invitation" ? ` (${sorted(i.data?.motions)})` : ""}`,
        !LIGHT.includes(i.kind),
      );
    if (r.op === "office.task") {
      if (i.kind === "letter")
        add(
          `letter ${i.data?.kind} to ${i.member}${about(i.data?.kind)}`,
          !LIGHT.includes(i.data?.kind),
        );
      else if (i.kind === "telephone") add(`telephone ${i.member}`);
      else
        add(
          `task ${i.kind}${i.kind === "find-responsible" ? ` about ${i.about}` : ""}`,
          false,
          i.kind === "find-responsible" ? { loose: true } : {},
        );
    }
    if (r.op === "documents.make") {
      if (i.kind === "agenda") add(`agenda: ${sorted(i.data?.motions)}`, true);
      if (i.kind === "result") add(`result of ${i.about}: ${said(i.data)}`, true);
      if (i.kind === "minutes")
        add(
          `minutes: ${sorted((i.data?.results ?? []).map((x) => `${x.motion} ${x.passed ? "passed" : "failed"}`))}`,
        );
    }
    if (r.op === "hall.tell")
      add(
        `hall ${i.kind} about ${i.about}${i.kind === "result" ? `: ${said(i.data)}` : i.kind === "ballot-refused" ? `: ${i.data?.by} for ${i.data?.for}` : ""}`,
        true,
      );
  }
  return out;
}
export function invariants({ records, heard }) {
  const out = [];
  const say = (rule, what) => out.push({ rule, what });
  const results = records.filter((r) => r.op === "documents.make" && r.input.kind === "result");
  const motions = Object.fromEntries(
    heard.filter((e) => e.type === "motion.sent").map((e) => [e.payload.motion, e.payload]),
  );
  const seen = new Set();
  for (const r of results) {
    const { about, data: d } = r.input;
    if (seen.has(about)) say("a motion is decided once", about);
    seen.add(about);
    const voters = new Set(
      heard
        .filter(
          (e) =>
            ["ballot.cast", "letter.vote"].includes(e.type) &&
            e.payload.motion === about &&
            e.at <= r.at,
        )
        .map((e) => e.payload.for ?? e.payload.member),
    );
    if (d.yes + d.no + d.abstain > voters.size) say("nobody votes twice", about);
    const t = motions[about];
    const passed = t?.changesArticles ? d.yes > 0 && d.yes * 4 >= (d.yes + d.no) * 3 : d.yes > d.no;
    if (!!d.passed !== passed) say("the majority decides", about);
  }
  const left = Object.fromEntries(
    heard.filter((e) => e.type === "member.left").map((e) => [e.payload.member, e.at]),
  );
  for (const r of records) {
    const to =
      r.op === "mail.send"
        ? r.input.to
        : r.op === "office.task" && r.input.kind === "letter"
          ? r.input.member
          : undefined;
    if (to in left && r.at > left[to]) say("who has left gets nothing", `${to} ${r.input.kind}`);
  }
  return out;
}
