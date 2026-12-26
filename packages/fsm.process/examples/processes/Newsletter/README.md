# Newsletter

**No process code, with a fan-out.** Every state of Newsletter and of its child NewsSection is an
events table, and what a state does on entry is declared in the chart too: the texts of its forms,
the children it spawns, the files it writes. There is no `triggers/`, `handlers/` or `scripted/`
folder.

- **Plan** asks for the sections (`outline`). Its message and its field's description are written
  from the run's data (`${params.title}`), and the field starts with `constants.topics`
  (`defaults`). The table turns the answer into `sections`, a list of `{ id, heading }`
  (`split`, `slug`). An answer that names no section (only commas and spaces) satisfies no rule:
  the engine asks the outline again, as `Plan/2`, and the message shows why
  (`${state.reason}`, the `message` of the rule that tests the answer).
- **Sections** spawns one **NewsSection** per section (`spawn.forEach: vars.sections`), keyed
  `section-<id>-v<visit>`, with the section's parameters. `skipIf` skips a section whose text is
  already in the shared data (`"sections/<id>.md" in shared`) unless the reviewer sent it back, so a
  revisit spawns only what is missing. The keys go into `written` (`into`). The table joins:
  `children.all(c, c.status == "done" && c.end == "published")`.
- **NewsSection** asks a person for the text (`Write`; the reviewer's note is in the message when
  there is one), then **Publish** writes it to the run's shared data, `sections/<id>.md`
  (`write` with `shared: true`).
- **Compose** writes `newsletter.md` from the shared data on entry: the title, the contents sorted by
  heading (`sortBy`) and every section in the planned order (`join`, `shared["sections/" + s.id +
  ".md"]`).
- **Review** shows the newsletter in the form's message and publishes it, or sends sections back
  (`redo`, with a `note`): the process goes back to Sections, which spawns only those.

The scripted answers first give a blank outline (asked again), then plan three sections, write them, send Events back with the note "Give the
date.", write Events again (one child, `root.4`) and publish.

## How to run it

From `packages/fsm.process`:

```sh
pnpm example Newsletter              # answer each form in the terminal
pnpm example Newsletter --answers    # play the scripted answers (examples/answers.json)
node scripts/cli.mjs validate examples/processes
```

## What the user sees

```
┌─ root/Plan/1/outline
│ ▌ Plan "The December issue": name its sections.
│ Sections*: [Releases, Events]
…
┌─ root/Plan/2/outline
│ ▌ Plan "The December issue": name its sections.
│ ▌ Name at least one section: the answer held only commas and spaces.
…
┌─ root.4/Write/1/text
│ ▌ Write the section "Events" of "The December issue". The reviewer asks: Give the date.
│ Text*: [News about Events.]
…
┌─ root/Review/2/review
│ ▌ Publish "The December issue"? It has 3 sections and 204 characters:
│ ▌ The December issue
│ In this issue (A to Z): Events, Hiring, Releases.
…
run r1: ended (published)
```
