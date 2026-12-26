# People: forms, approvals, choices, notices

A person's step is a leaf with an `asks` entry: its handler opens the form, its trigger reads `form:<id>` and assigns the answer (`example/processes/Talk`: `Propose` re-asked until usable, `Chair` a choice with text, `Committee` an approval, `Confirm` showing a file). Forms are per visit; one sent back for editing reopens pre-filled. A form asking to review, approve or act on earlier work shows it (in `message`, or the file in `display`), pinned by one path's `forms` check (a scripted answer never misses it).

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` (a reject's reason in `comment`; as an acknowledgement, read `reject` as a decline) |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }`, one event per option |
| `files` / `edit-document` + `document.path` | `{ files: [ref…] }` / `{ text }` |

```ts
type Request = { status: "answered" | "declined" | string; answer?: { value?: any; reason?: string };
  answeredBy?: { kind: string; id: string; name?: string } | "deadline" }; // a CLI run answers as id "user"
```

A decline is the form's own status (`answer.reason`). Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }` (the initiator, whose answer ends the state; the host checks it), `deadline` with `onExpiry` (`expire`, `default`). A later step for whoever answered earlier addresses every role that person may hold, the earlier trigger assigning `answeredBy` for its message to name (in `RESULT.md`).

- **Schema**: a flat object of string, number, integer, boolean properties; `enum` (strings only: yes/no is a boolean, a rating an integer), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, `format` (`date`, `date-time`, `email`, `uri`: shown, not checked, so parse a date). The engine refuses answers breaking these, except text of spaces (passes `minLength`: trim it). A field one choice needs (a send-back's question) is optional, checked by the trigger.
- **A choice with text** (approve, reject, send back with a question): a `decision` string enum plus text fields. A reason only one answer needs: folded into the choice (`close-duplicate`) when few, else a second form.
- **A list** (questions, voters, items picked from a list): a string, one item per line or comma-separated, split by the trigger (no arrays); picked items are checked against the list, re-asked when one is not on it.

## Patterns

- **Asked until given** ("ask for the file", "say why"): an unusable answer returns an event back to the same state (`["Propose", "unusable", "Propose"]`) with a note (code.md, "Reasons"); outputs a re-ask may leave unchanged are optional.
- An answer feeding an earlier step goes back to it, in a variable its prompt reads.
- A person acting in an outside system and reporting back: a form recording the result, no agent, no fake.
- A setup check ("you should have an account by now") stays where the source puts it, after the checks needing nobody; placed nowhere, right before the first step needing it.
- **Something unusual to confirm**: a decision (its reading of "unusual" in `RESULT.md`), then an approval on that branch only; approve sets `confirmed`, read by the decision's next visit; reject sends the work back with the reason (no work: back to the choice; no choice form: the non-success end). A path each. A choice the source trusts but asks to flag still passes the gate.
- **A notice** ("remind them to do X"): `ctx.show("notice", text)` in the handler of a state waiting for a person or a file, never a state. When a later step needs what it is about, the value is a start parameter without default and a decision (`given`, `missing`): missing, a source asking for a setup first ends on an end named after the condition (`unconfigured`), its result saying what to do, never a form asking for the setup's result; a form asking for the value only where the source asks for it (its decline: that end); a value one option uses: go on without that option.
- **A report for a person who decides**: written before the form, which shows it (`display`, `Talk/Confirm`). One written after goes to a second form (earlier answer as `default`) only when the report can change the decision and the source has the person decide after it; else it feeds the next step and the decision stands, or the second form is an assumed step in `RESULT.md`.

## Declines

Every form can be declined, as an event. A decline goes to an end by returning that end's event; triggers assign `status` naming its cause (`declined`, `withdrawn`, `cancelled`), the same value for that cause in every form. A decline goes:
- of a form asking for something the work can do without: on without it, a variable saying so;
- to the source's end that fits (an approver declining rejects: `Talk/Chair`; a responder declining did not act);
- else to the source's non-success end, a step after an approval's too (`Talk/Confirm`, `Talk/Schedule` return `decline`), even when that end names an act nobody did; with several, the one handing the work on (`escalated`), else one doing nothing outside; a source limiting it in time ("withdrawn before the contract starts") sends an earlier decline there and gives a later one a new end;
- only when the source names no such end: one new `cancelled` end doing nothing outside (`Programme/Lineup`).

A reject the source routes nowhere goes back to the step that made the work, its comment as `facts.reason`. A decline passing through to the root's end is a leaf returning that end's event at once. Record each choice in `RESULT.md`.

**Paths**: one per place declines lead (forms reaching the same end share one; list the others). A loop a person drives: one path repeating a whole round exactly (same answers and question), which may reach the bound; asked-until-given: the same unusable answer twice, then a usable one; one path may serve several of these.
