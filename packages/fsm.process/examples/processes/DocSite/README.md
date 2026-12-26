# DocSite

**A documentation site written by agents, one sub-process per section.** From a folder of
sources (a repository checkout), DocSite writes a deepwiki-style site: an overview page and one
page per section of a thematic table of contents (architecture, how-tos, step-by-step tutorials,
commands, using it with agents). It runs on the engine with every agent called through the CLI
agent adapter (statewalker/statewalker-fsm#356).

```
Plan ─▶ Sections ─▶ Assemble ─▶ Overview ─▶ CheckLinks ─▶ Review ─▶ Approve
(agent)  (spawns a           ▲    (agent)     (code)       (agent)   (a person)
         DocSection per      │                               │
         section, 3 at once) └──── Revise ◀── revise ────────┘
                                  (spawns a DocSection per section sent back)
```

- **Plan** (agent: `Read`, `Glob`, `Grep`) reads the `source` folder and proposes the table of
  contents, `toc`: 8 to 10 items, each a title, a topic and the **prompt** that writes it, plus
  the `inventory` of files the sections may cite. Its trigger checks the shape (every topic
  covered, unique slugs) and sends a malformed one back (`replan`).
- **Sections** spawns one **DocSection** per item (`section-<id>`). The engine runs at most three
  at once: `limits.concurrency: 3` in `process.json` (the others wait their turn, in order).
- **DocSection** gathers the section's sources (agent: `Read`, `Glob`, `Grep`), drafts it (agent:
  `Write`, the page in `section.md`) and checks it (code: title, length, a `## Sources` list). A
  first draft that fails the check goes back once with the problems. A section whose agent fails
  waits in **Stuck** for a person: try again, or skip it. The checked section is shared with the
  site (`shared:/sections/<id>.md`).
- **Assemble** writes `site/<id>.md` from the shared sections; **Overview** (agent) writes
  `site/index.md`; **CheckLinks** (code) checks every link between pages, every anchor and every
  cited source file.
- **Review** (agent) reads the whole site for terminology, overlaps, contradictions and broken
  links, and may send sections back (`sendBack`, with a reason each). **Revise** gives each one to
  a new DocSection with the reason and the previous text; the site is assembled, linked and
  reviewed again. One round of send-backs at most.
- **Approve** asks a person to publish the site, showing the overview page.

The charts ask for kinds of model, not vendor models ([Model tiers and effort](../../../docs/authoring.md#model-tiers-and-effort)):
both processes default to `"agent": { "tier": "small", "effort": "low" }` at their root, for
reading and extraction (Gather) and the overview (Overview); Plan, which designs the site, asks
for `big` at `high` effort; Review, which judges the site, and Draft, which writes a section
against its prompt, ask for `normal` at `medium`. With `--agent claude` these are
claude-haiku-5-5, claude-opus-5-6 and claude-sonnet-5-6 (`--tier small=<model>` and the like
override them).

## How to run it

### In the debugger

The debugger runs on statewalker-platform, in its processes application
([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes); it left this repository with the explorer,
statewalker/statewalker-fsm#470). Its examples application (`org.statewalker.app.process-examples`)
holds fsm.process's example processes, their agents played by their scripted stand-ins, and
DocSite's registered run (below), imported with `import-run`: no agent is called, every agent
state replays what the real run recorded. Its README says how to serve the page.

### From the command line only

From `packages/fsm.process`:

```sh
pnpm example DocSite --answers                 # the scripted stand-ins play the agents
pnpm example DocSite --answers --fake claude   # the fake CLI as `claude` (no model)
# A real run: build, start, then answer the approval
pnpm cli build examples/processes --home /tmp/docs
pnpm cli start DocSite --run docs --agent claude --home /tmp/docs \
  --params '{"source":"/path/to/webrun-vcs","project":"webrun-vcs"}'
pnpm cli answer docs publish --home /tmp/docs --set decision=approve
```

Until statewalker/statewalker-fsm#361 is fixed, `start` may report the run waiting (and exit,
stopping their agents) as soon as one section asks a person while others still work; a section
stopped so fails into its Stuck form and is retried.

The pages are the run's files, under `runs/<run>/instances/root/data/site/` in the home.

**The stand-ins** (`scripted/`, from `lib/demo.ts` of both processes) write a small made-up site
and misbehave on purpose, to show the recovery paths: the `commands` section's first draft
fails (a person answers **Try again** in its Stuck form, `root.7/Stuck/recover`), and
`tutorial-first-repo` links a heading the command reference lacks, which the link check finds and
the review sends back. `examples/agent.json`, the fake CLI's script, is made from the same
material by `packages/fsm.process/examples/docsite-agent.ts`.

## A real run: the sample

[`examples/sample/`](examples/sample/index.md) is the site a real run wrote about
[webrun-vcs](https://github.com/statewalker/webrun-vcs) (a shallow checkout of `main`, 2026-12-15),
every agent `claude` (haiku, when the charts still pinned `"model": "haiku"`) through the CLI agent adapter:

| | |
| --- | --- |
| Sections | 10 planned (3 architecture, 2 how-to, 2 tutorial, 2 commands, 1 agents), 11 pages with the front page, about 7,900 words |
| Sub-processes | 11 DocSections: 10 written three at a time, 1 sent back |
| Agent calls | 29, three of them failed: two killed when `fsm-process start` exited while they ran (statewalker/statewalker-fsm#361), one that left its `sources` output out; each section waited in Stuck and was retried from the debugger |
| Links | 136 checked (page links, anchors, cited source files), none broken |
| Send-backs | 1: the review found `agents-guide` contradicting `architecture` on which files may import `node:*`; the rewrite states the rule as `biome.json` has it |
| Wall time | 12 min from start to the approval form, about 4 of them with three sections waiting in Stuck for a person |

## The registered run: debugging without calling the agents again

The real run is kept in git, once: [`examples/run/`](examples/run/run.json) holds its run
repository as a git bundle, its run index entry and the bundles of the definitions it is pinned
to. `seedDocSiteRun(home)` (`packages/fsm.process/examples/docsite-run.ts`) unbundles it into
a host's home and adds each scenario of `run.json` as an alternative of it: a branch
`alternatives/<scenario>` of the same repository, restarted from a stamp of the run.

| Scenario | From |
| --- | --- |
| `scenario-sections` | the table of contents (`planned`), opened paused |
| `scenario-recovery` | the first failed section (root.7 into `Stuck`) |
| `scenario-approval` | the coherent review, at the publish approval |

Their agent states replay the calls the run recorded (the host's `recorded` adapter), so every
later session, test and screenshot works on the same results and calls no agent. Restart from
here in the debugger adds one more branch, replaying the same way. In a real mode,
`seedDocSiteRun(home, { agents: "live" })` binds the scenarios to the host's own agents
(`cliAdapter("claude")`): each run of them calls the agents again.

## Screenshots

Taken by the debugger app's `pnpm test:docsite:shots`, before the app moved to statewalker-platform
(statewalker/statewalker-fsm#470), on the registered run and its scenarios; 10 and 11 were taken
live, during the real run. The flows run there now ([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes),
`tests/docsite.test.ts`), the timeline's zoom (12) in fsm.process.view-shadcn's `pnpm test:e2e`. A scenario is branched off the recorded run hours after it, so in real time its
recorded start fills the timeline: the scenarios' screenshots show the timeline one step per event
(the Events scale).

1. [The run tree](examples/screenshots/01-run-tree.png): three section sub-processes at work, seven waiting their turn (`limits.concurrency: 3`).
2. [A breakpoint](examples/screenshots/02-breakpoint.png): the run stopped on the first section to enter `Draft`, the other sections' events held.
3. [A step](examples/screenshots/03-step.png): Step into lets one held event through (root.2 now drafts too).
4. [A section's state data](examples/screenshots/04-section-data.png): root.1 at its `Draft`, with the notes its Gather agent wrote about webrun-vcs.
5. [The timeline, travelled back](examples/screenshots/05-timeline-travel-back.png): the registered run's cursor moved back to the rewrite of the section the review sent back.
6. [An approval answered in the UI](examples/screenshots/06-hitl-approval.png): the site's publish request, with the overview page attached.
7. [Failed sections](examples/screenshots/07-failed-sections.png): three sections whose agents failed wait in `Stuck` for a person; root.7's chart shows its `retry` edge.
8. [Their recovery](examples/screenshots/08-recovered.png): each retried from the Requests panel, its recorded calls replayed, the site on to its approval.
9. [Restart from here](examples/screenshots/09-restart-from-here.png): an alternative branched at that point, replayed to the approval in a moment.
10. [The real run's failed sections, live](examples/screenshots/10-real-failed-sections.png): three sections in `Stuck` at once on webrun-vcs.
11. [The real run, recovered live](examples/screenshots/11-real-recovered.png): the three retried from the UI, haiku at work again.
12. [The timeline, zoomed](examples/screenshots/12-timeline-zoomed.png): Ctrl + wheel over the real run's revision, whose short Gather and Draft now show their whole names.
13. [The Events scale](examples/screenshots/13-timeline-events-scale.png): every two neighbouring events the same distance apart, so the recovery scenario's sections get their share of the axis.

## What the user sees

```
run r1: hosted
answers[0] answers root.7/Stuck/recover        # the command reference's agent failed: retry
answers[1] answers root/Approve/publish        # Publish the webrun-vcs documentation site?
run r1: ended (approve)
```
