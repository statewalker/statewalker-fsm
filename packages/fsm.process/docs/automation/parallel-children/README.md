# What the engine does with parallel child processes

Tried on `main` at `8bf2abcb` (29 December 2026) with two small libraries, each also with the host closed and opened
again between the acts. All six plays end as they should.

    node --experimental-transform-types --no-warnings live-news.mjs
    node --experimental-transform-types --no-warnings late-children.mjs

(`@statewalker/fsm` and `@statewalker/fsm-validator` must be built first.)

| Question | Answer |
| --- | --- |
| Can one state start children of different kinds? | Yes: `ctx.spawn` under its own key for each (also the example `Trip`). |
| Does the parent go on while they run? | Yes, if the state that starts them is a composite: its inner states move, the children live as long as it. A leaf that starts children cancels them when it is left. |
| Can a running child tell its parent or a sibling something? | Yes: it writes shared data, and triggers that watch it react at once. An open form of a sibling is withdrawn this way. |
| Can children be added while others run? | Yes: the composite's handler waits with `ctx.step.waitForEvent` and spawns for each event. |
| Does it stand a restart? | Yes, for an orderly close and open between the acts. A hard stop was not tried here. |

Not there:

- **No joint move.** Several processes react to one shared write each in its own step. For a moment they differ.
- **Shared data is per run.** Two runs started apart can not see each other.
- **A sibling's state is not readable**, only what it writes to the shared data. The parent sees status and end.
- **Not tried:** two children that decide against each other at the same moment (a versioned write lets the first win).

`docs/interwoven` (branch `claude/interwoven-processes`) put each storyline in a run of its own. So its list of what the
engine lacks is about separate runs, not about children of one run.
