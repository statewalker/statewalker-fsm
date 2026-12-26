# Chart and manifest

Shapes: `example/processes/Talk/` (`process.json` with a defaulted parameter; `process.fsm.json` with a composite `Selection`, forms, a data decision `Length`, a pass-through `Accepted`, an agent `Blurb`).

- `process.json`: `name` is the folder name; `parameters` (JSON Schema) is the input at start (what a parent passes, a root's `--params`); each becomes a variable, its `default` the source's value; descriptions and messages name the parameter, never its value.
- Keys: states PascalCase, events camelCase; a state key never repeats in a chart.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent, whose parent then sees the same event. `"*"` matches any state or event; an unhandled event bubbles up.
- A **composite** (`transitions` and `states`, no `events`) groups one goal's stages. Inner paths reaching one outcome end in one pass-through leaf sending the parent's exit (`Accepted`).
- A **leaf** declares `events` (`{ name: "the fact" }`), each a value its trigger or agent can return. Every description is an imperative, a decision's and a pass-through's too ("Route by length: the committee above 30 minutes.").
- Data: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. An input path is an exact file (an output may be a pattern; its reader declares each file, or is an agent with `Read`). A leaf with a handler or prompt declares an output. Variables are untyped JSON: the producer fixes the shape, the reading trigger checks it.
- `roles`: a state's participants from the `Cast` (the root: every role). Each event description names its sender: a person ("The chair accepted the proposal."), an agent whose output passed its check ("The writer's blurb passed the check."), a check or decision ("The length read above 30 minutes."), a handler ("The handler wrote programme.md.").
- **An event is one fact**: two facts joined by "or" or "and" are two events; a reject and a decline sharing one are described by the fact they share ("The chair did not accept the proposal.", never "rejected or declined").
- **Ends**: each result the caller acts on differently (the state an item is left in, a closing reason) is its own end, a final decision routing to each when one effect step serves all; one end with a variable only when results differ in data alone. Several causes of one source end share it, `status` naming the cause.
- **Engine events** `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build. A trigger returning one lists it in its leaf's `events` too (P2), described only as the engine's fact ("The work failed.", "The work ran out of time."), its cause in `facts.reason`. Route each in the leaf's own parent, then where the composite's exit goes (`["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`): `validate` does not accept a `["*", "failed", ""]` higher up instead.

## Decisions from data

A leaf without handler whose trigger returns one event per branch, exhaustively; its `route` output is `"required": false`. An absent variable is a branch like any other.

## Loops

- **Sent back**: a transition back (`["Review", "reject", "Draft"]`), the rejecting trigger returning `facts: { reason }` (code.md), even across a composite's exit; the reason reaches its sender too, so word it as a fact about the input ("design/nope.md does not exist"). States in the loop keep their outputs required.
- **Bounded when the source says**: "retry up to two times" is three attempts in all (record the reading in `RESULT.md`). Count rounds in a variable (set on entry, raised by the looping trigger) or `state:visit`, and route `limit`. A form keeps its schema, so past the limit its trigger answers the forbidden choice with an event back to the same form (`facts: { reason: "No rounds left" }`) or routes it to the bounded branch; a path pins that visit. When the source accepts at the bound ("after two rounds it goes out as is"), the bound is its own event sent by the check (`acceptedAsIs`), routed where success goes, the remaining notes kept in a variable.
- Only a fact a later step reads, or the source makes binding, may fail a check; a soft rule ("under 400 words") stays in the prompt.

## Validator

P11 (a handler reads an undeclared variable): declare it an input, `"required": false` when only a later visit has it.
