// Stand-in for ReviewSpec: conclusions keyed by the spec's title line (the real agent reads the
// same spec). The rate-limiter spec gets a report over the word limit on the first try.
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const padding = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");

const TABLE: Record<string, { lines: string[]; worst: string }> = {
  "#12 Login form": {
    lines: ["- (a) missing: > Lock the account for 15 minutes after 5 failed attempts. No lockout in the diff."],
    worst: "no account lockout after 5 failed attempts",
  },
  "Spec: CSV export": {
    lines: [
      "- (c) wrong: > The CSV has the columns id, date, total, in that order, with a header row. Columns are date, id, total and there is no header.",
      "- (c) wrong: > Totals are written with two decimals. `String(o.total)` drops decimals.",
    ],
    worst: "CSV columns are out of order and the header row is missing",
  },
  "Spec: dark theme": {
    lines: ["- (a) missing: > The choice is remembered across visits (localStorage key `theme`)."],
    worst: "the theme choice is not remembered",
  },
  "#13 Rate limiter": {
    lines: ["- (a) missing: > The window resets every minute.", "- (a) missing: > Over the limit, answer HTTP 429."],
    worst: "the per-minute window never resets",
  },
};

export async function ReviewSpec(call: Call) {
  const spec = String(call.inputs.spec ?? "");
  const again = /## How the previous visit ended/.test(call.prompt);
  const key = Object.keys(TABLE).find((k) => spec.includes(k));
  const entry = key ? TABLE[key] : { lines: [], worst: "none" };
  const wordy = key === "#13 Rate limiter" && !again;
  const body = [...(entry.lines.length ? entry.lines : ["No findings: the diff does what the spec asks."]), ...(wordy ? ["", padding(420)] : [])].join("\n");
  await call.files.write("/spec-review.md", enc(body + "\n"));
  return { outputs: { findings: entry.lines.length, worst: entry.worst }, summary: wordy ? "too long" : "report" };
}
