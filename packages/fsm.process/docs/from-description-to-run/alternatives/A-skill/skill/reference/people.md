# People: forms, approvals, choices, notices

A person's step is a leaf with an `asks` entry and a table reading `forms.<id>` (tables.md, "Form leaf"; `example/processes/Proposal` `Approve`, an approval sending work back). Forms are per visit; one sent back for editing reopens with `defaults` from the last answer (`"defaults": { "item": "has(vars.request) ? dyn(vars.request.item) : dyn(null)" }`: on the first visit the variable is absent). A form asking to review, approve or act on earlier work shows it in its `message` (`${files["proposal.md"]}`, `${vars.x}`).

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` (a reject's reason in `comment`; as an acknowledgement, read `reject` as a decline) |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }`, one rule per option |
| `files` / `edit-document` + `document.path` | `{ files: [ref…] }` / `{ text }` |

A decline is the form's own status (`forms.f.status == "declined"`, its text `forms.f.reason`). Optional: `addressee: { kinds: ["person"], roles: [...] }` (whose answer ends the state), `deadline` with `onExpiry` (`expire`, `default`; `forms.f.status == "expired"`).

- **Schema**: a flat object of string, number, integer, boolean properties; `enum` (strings only: yes/no is a boolean, a rating an integer), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, `required`, `format` (`date`, `date-time`, `email`, `uri`: shown, not checked). The engine refuses answers breaking these, except text of spaces (passes `minLength`: test `trim(...) != ""`). A field one choice needs (a send-back's question) is optional, tested by that choice's rule.
- **A choice with text** (approve, reject, send back with a question): a `decision` string enum plus text fields. A reason only one answer needs: folded into the choice (`close-duplicate`) when few, else a second form.
- **A list** (questions, voters, items picked from a list): a string, one item per line or comma-separated, split in the rule's `set` (`split(forms.f.value.items, "\n")`); picked items are checked against the list (`.all(i, i in vars.list)`), else re-asked with a `message`.

## Patterns

- **Asked until given** ("ask for the file", "say why"): the rule testing the field has a `message`; an unusable answer is asked again by the engine (`reask`, unbounded: the person may decline).
- **A person's answer to a send-back is taken as given**, changed or not: never re-ask because nothing changed (only an agent's revision is checked for change); a re-ask the source does not state is an assumption in `RESULT.md`.
- An answer feeding an earlier step goes back to it, in a variable the rule `set`s and the earlier state's prompt reads.
- A person acting in an outside system and reporting back: a form recording the result, no agent, no fake.
- **Something unusual to confirm**: a decision (its reading of "unusual" in `RESULT.md`), then an approval on that branch only; approve `set`s `confirmed`, read by the decision's next visit; reject sends the work back with the reason (no work: back to the choice; no choice form: the non-success end). A choice the source trusts but asks to flag still passes the gate.
- **A notice** ("remind them to do X"): its text in the `message` of the form the person sees at that point. When a later step needs what it is about, the value is a start parameter without default and a decision (`given`, `missing`): missing, a source asking for a setup first ends on an end named after the condition (`unconfigured`), never a form asking for the setup's result; a form asking for the value only where the source asks for it (its decline: that end); a value one option uses: go on without that option.
- **A report for a person who decides**: written before the form (an agent output or a `write`), which shows it; one written after feeds the next step and the decision stands, unless the source has the person decide after it (a second form, the earlier answer as `defaults`).
- **A later step for whoever answered earlier** addresses every role that person may hold; say so in `RESULT.md`.

## Declines

Every form can be declined, and the table takes each decline (`DECLINE` otherwise: the engine asks again). A decline goes:
- of a form asking for something the work can do without: on without it, a variable saying so;
- to the source's end that fits (an approver declining rejects; a responder declining did not act);
- else to the source's non-success end, a step after an approval's too, even when that end names an act nobody did; with several, the one handing the work on (`escalated`), else one doing nothing outside; a source limiting it in time ("withdrawn before the contract starts") sends an earlier decline there and gives a later one a new end;
- only when the source names no such end: one new `cancelled` end doing nothing outside.

Several causes of one end share it: each rule into it sends the end's own event and `set`s `status` naming its cause (`declined`, `withdrawn`, `cancelled`). A reject the source routes nowhere goes back to the step that made the work, its comment as the rule's `reason`.
