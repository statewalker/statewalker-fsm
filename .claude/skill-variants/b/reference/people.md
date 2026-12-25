# People: forms, approvals, choices, notices

A person's step is a leaf with an `asks` entry: its handler opens the form, its trigger reads `form:<id>` and assigns the answer. Forms are per visit; one sent back for editing reopens pre-filled. A form asking to review, approve or act on earlier work shows it (in `message`, or the file in `display`), pinned by one path's `forms` check: a scripted answer never misses it.

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` (a reject's reason in `comment`; as an acknowledgement, read `reject` as a decline) |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }`, one event per option |
| `files` / `edit-document` + `document.path` | `{ files: [ref…] }` / `{ text }` |

A decline is the form's own status (`answer.reason`). Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }` (the initiator, whose answer ends the state; the host checks it), `deadline` with `onExpiry` (`expire`, `default`). Addressees are roles only: a later step for "the reviewer who claimed it" addresses every role that person may hold and names who answered (`answeredBy`, assigned earlier) in its message; list it in `RESULT.md`.

- **Schema**: a flat object of string, number, integer, boolean properties; `enum` (strings only: yes/no is a boolean, a rating an integer), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, `format` (`date`, `date-time`, `email`, `uri`: shown, not checked, so parse a date). The engine refuses answers breaking these, except text of spaces (passes `minLength`: trim it). A field one choice needs (a send-back's question) is optional, checked by the trigger.
- **A choice with text** (approve, reject, send back with a question): a `decision` string enum plus text fields. A reason only one answer needs: folded into the choice (`close-duplicate`) when few, else a second form.
- **A list** (questions, voters, items picked from a list): a string, one item per line or comma-separated, split by the trigger (no arrays); picked items are checked against the list, re-asked when one is not on it.

```ts
type Request = { status: "answered" | "declined" | string; answer?: { value?: any; reason?: string };
  answeredBy?: { kind: string; id: string; name?: string } | "deadline" }; // a CLI run answers as id "user"
export const Chair = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined, v = r?.answer?.value;
  if (r?.status === "declined") return "cancelled";
  if (!v) return undefined;
  if (v.decision === "sendBack" && !v.question?.trim()) return { event: "unclear", assign: { note: "Say what to change." } };
  if (v.decision === "sendBack") return { event: "sendBack", facts: { reason: v.question }, assign: { question: v.question } };
  return { event: v.decision === "accept" ? "accept" : "decline", assign: { chairDecision: v.decision } };
});
export function Propose(ctx: Ctx) { ctx.form("abstract", { default: ctx.variables.proposal, message: ctx.previousReason }); } // handler
```

## Patterns

- **Asked until given** ("ask for the file", "say why"): an unusable answer returns an event back to the same state (`["AskSpec", "unusable", "AskSpec"]`) with a note (code.md, "Reasons"); outputs a re-ask may leave unchanged are optional. A loop in `MAPPING.md`.
- An answer feeding an earlier step (a file the search missed) goes back to it, in a variable its prompt reads.
- A person acting in an outside system and reporting back: a form recording the result, no agent, no fake. A step given to no one ("the item is ordered"): a role named after the act (`purchaser`), in `RESULT.md`.
- A setup check ("you should have an account by now") stays where the source puts it, after the checks needing nobody; placed nowhere, right before the first step needing the value.
- **Something unusual to confirm**: a decision (its reading of "unusual" in `RESULT.md`), then an approval on that branch only; approve sets `confirmed`, read by the decision's next visit; reject sends the work back with the reason (no work: back to the choice; no choice form: the non-success end). A path each. A choice the source trusts but asks to flag still passes the gate.
- **A notice** ("remind them to do X"): `ctx.show("notice", text)` in the handler of a state waiting for a person or a file, never a state. When a later step needs what it is about, the value is a start parameter without default: a decision (`given`, `missing`), then a form asking for it with the notice as message; its decline ends on an end named after the condition (`unconfigured`) or the source's outcome without it; a value one option uses: go on without that option.
- **A report for a person who decides**: written before the form, which shows it (`display: { kind: "file", path: "verify.md", label: "What the check found" }`); one written after goes to a second form confirming or changing the choice (earlier answer as `default`).

## Declines

Every form can be declined, as an event. When a reject and a decline end alike, triggers assign a variable telling them apart (`reviewAnswer: "declined"`, one value for every form's decline). A decline goes:
- of a form asking for something the work can do without: on without it, a variable saying so;
- to the source's end that fits (an approver declining rejects; a responder declining did not act);
- else to the source's non-success end (never one another pattern added), with `status: "withdrawn"`, even when that end names an act nobody did; a source limiting it in time gives a later decline one new end;
- with several non-success ends, to the one handing the work on (`escalated`); none handing it on, all outside effects, or none at all: one new `cancelled` end doing nothing outside.

A decline passing through to the root's end is a leaf returning that end's event at once. Record each choice in `RESULT.md`.

**Paths**: one per place declines lead (forms reaching the same end share one; list the others). A loop a person drives: one path repeating a whole round exactly (same answers and question), which may reach the bound; asked-until-given: the same unusable answer twice, then a usable one.
