Read `source.md` (the written process) and `source.lines.md` (the same text, each line prefixed by its number). List every element the source names, so that no later stage needs to reread the source to find one.

## Kinds

- `entity`: a thing whose state the source tracks (a request, a document, an account), with `facts`: the characteristics the source observes on it ("carries a signature", "is listed in the register"). Its stages (`active`, `outdated`) are labels, set by what happens to it: a time passing, a measure crossing a threshold, an act.
- `step`: work someone or something does ("drafts", "reviews", "posts").
- `decision`: a choice between routes ("if", "otherwise", "unless", "when … else").
- `wait`: waiting for a time, a deadline, a measure reaching a threshold ("at 20 years of age") or a reply from outside.
- `loop`: work that goes back or repeats ("send it back", "again", "until", "retry up to two times"). An ask repeated until the answer is usable is a loop.
- `end`: how the work finishes ("done when", "closed", "stop"), each result the caller acts on differently its own item.
- `actor`: who acts, decides or receives: a job, an agent, a service. Alternatives for one act ("the lead or a deputy") are one actor item.
- `artifact`: a thing made or handed on: a file, a form, a message, a report, a list of required contents.
- `system`: something outside the run it reads or changes: a repository, a tracker, email, a calendar, a URL, files it refers to.
- `rule`: a constraint across steps ("always", "never", "at any time", a limit, an order such as "urgent ones first"), and each "done when".
- `context`: background a step needs that asks for no work.

For an agent skill as source: "ask the user" is a person's step and the user an actor; the skill's own agent is one actor; a skill or tool it calls is a system; the opening request it answers is an artifact.

## Processes

List each process the source holds, of one of two kinds (or both, one nested in the other):

- a **lifecycle**: the states of one entity, named by the facts that hold in each. "A document is active until thirty days after publication, then outdated." gives a lifecycle of the document, its change a measured time.
- a **workflow**: a sequence of stages producing or changing entities. "Gather the figures, then write the summary." gives a workflow: gather, write.

A workflow's stage may drive an entity's lifecycle (a review stage moves a draft from written to approved). Each process names the items it comes from in `from`; a lifecycle also names its `entity` item.

## Rules

- One item per element. A sentence asking for several things gives several items; an element named on several lines is one item, listed on each of those lines.
- `quote` is the source's exact words for the item, copied from `source.md`: a contiguous span, spacing aside. Never paraphrase, never fix typography, never join pieces from two places.
- `text` is your short name for the element.
- Every non-blank line of `source.md` (by its number in `source.lines.md`) is in `lines`: with the ids of the items it names, or `ignored` with the reason (a title, formatting, an example, what follows the end, the source's own runtime needs). Every item is on at least one line.
- Ids are `I1`, `I2`, … in the source's order.

## Write

`model/inventory.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "items": [
    { "id": "I1", "kind": "actor", "text": "author", "quote": "The author writes a draft" },
    { "id": "I2", "kind": "step", "text": "write the draft", "quote": "writes a draft" },
    { "id": "I3", "kind": "decision", "text": "editor accepts or sends back", "quote": "If the editor accepts it" },
    { "id": "I4", "kind": "entity", "text": "draft", "quote": "a draft", "facts": ["is written", "carries the editor's acceptance"] }
  ],
  "processes": [
    { "name": "draft lifecycle", "kind": "lifecycle", "entity": "I4", "from": ["I2", "I3"] },
    { "name": "editing", "kind": "workflow", "from": ["I2", "I3"] }
  ],
  "lines": [
    { "line": 1, "ignored": "title" },
    { "line": 3, "items": ["I1", "I2", "I4"] },
    { "line": 4, "items": ["I3"] }
  ]
}
```

Done when every quote occurs in `source.md`, every non-blank line is covered or ignored with a reason, every item is covered by some line, every entity lists its observed facts, every process names its items, and every lifecycle names an `entity` item.
