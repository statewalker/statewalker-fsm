## Evaluation of `p3-major-incident` (Formalize3): 17 / 24

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 |
|---|---|---|---|---|---|---|---|---|
| 3 | 1 | 1 | 2 | 2 | 3 | 3 | 2 | n/a |

C9 does not apply because the library has no agent states. That also leaves no tier, effort or agent prompt to judge.

**What I reran**
- **Shortened timers:** all 58 generated paths pass on both copies, using the compiler's own shortened-timer copies as the session did. All 58 traces match between the copies.
- **Real timers:** plain `check.sh` gives 46 PASS and 12 NOT ENDED on each copy, the same paths both times. All 12 are deadline paths. `RESULT.md` says this will happen.
- **My own paths:** I wrote nine more for storylines the generated paths miss or only partly play, and all end as expected. The process is sounder than its generated paths show. These don't count for C2.

## Three findings that matter most
1. **Standing duties run one after another.** The deputy's watch, the executive summary and the scribe's notes take turns after a round of work. The source has them running beside it, with a summary roughly every 30 minutes, and no timer drives that.
2. **Generated paths follow the chart's edges, not the source's storylines.** Only 4 of the 10 minimum paths are fully played. No path answers "unsure" or "recovering", refuses a suggestion, or posts publicly after an escalation. The `StandDown` process never runs in any path.
3. **A silent Incident Commander (IC) can stall the response.** Seven of the IC's forms have no deadline, so the deputy is never asked to take over there. The session's own review reported this and left it open.

## What the model could not express
- **Declared departures:** duties running beside the IC's steps, and a form addressed to one named person rather than a role.
- **Overstated:** part of the reason given is that one spawn starts only one kind of child. The skill's `reference/children.md` allows several kinds at once, so that limit is in the Formalize3 schema.
- **Real library limit:** a child tells its parent only how it ended, so a deputy running as a child cannot directly interrupt the IC's open form.
- **Missing and not declared:** service owners appear only as words in a message, with no role or departure.

## Top three changes
All files are under `packages/fsm.process/docs/from-description-to-run/formalize3/`.

1. **Parallel duties:** let one step start several kinds of children, including a repeating timed duty that ends with the parent's work. Change `model.schema.json` (`spawn`), `compiler/children.ts` and `compiler/chart.ts`, and explain it in `writer/GUIDE.md`.
2. **Storyline paths:** have `compiler/routes.ts` play every value of a fixed-choice field; by default it takes the first (line 86). Also add a `storylines` list to `model.schema.json` and `writer/GUIDE.md`, with one path generated for each.
3. **Silence on every form:** have `compiler/completeness.ts` report a role that has a deadline on some of its forms but not others. State the same rule in `writer/GUIDE.md`.

`evaluation.md` and `evaluation.json` are in the session's work folder, with all eight findings. I changed nothing in the repository and made no commits.
