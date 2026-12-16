# Expectations (for the evaluator only)

Source: statewalker-root's `followup` skill, copied verbatim. It was added in iteration 4 as an unseen scenario: no skill file names its states or uses it as an example. The files it points to (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`, `docs/process/*`) are not given. Assuming them, or treating them as outside resources a parameter names, is correct. Inventing their content is not.

- **Collect** (step 1): the issues come from a start input (a root ticket or a list of references). Each issue is checked: open, no live claim, not a duplicate. Issues failing the check are set aside with a reason, never dropped silently. The ordering (repositories by layer; bugs before features, dependencies first, then by number) is data work, an agent or code decision, and its result is a list of ordered lanes.
- **Parallel lanes** (steps 2-3): one child process per repository, all running at once. Inside a lane the issues run strictly in sequence: a loop over the ordered issues, or one child per issue spawned only after the previous one merged. The split of a lane of more than about seven issues into batches exists for the source's runtime (an agent's context window): modelled as batches, or marked out of scope with that reason in `MAPPING.md`; either is correct.
- **The gate** (step 4) runs per pull request and is not merged into the lane's own work:
  - a fresh reviewer (an agent state);
  - the judging (an agent, or a person);
  - the verdict: merge, re-verify after a critical fix (at most three passes, so a bounded loop), or Waiting on human.

  Either the parent runs the gate on each handback, or the lane runs it as its own child. The source puts it in the parent; a different choice must be reasoned in MAPPING.md.
- **Waiting on human** is an outcome per issue. It stops that lane: the lane hands back and does not restart its branch, and the other lanes go on. It must not fail the whole run.
- **Release** (step 5): one per repository, after its last issue. The version pull request goes through the gate, then publish, then a check that npm serves the versions. A brand-new package and a 404 from an existing one are branches that end with a "waiting on human" note, not failures.
- **Hand off** (step 6) collects every lane's results: the issue → PR → release table, the gate findings, the issues filed, and the Waiting on human list. If the list is not empty, the ticket gets `ready-for-human`.
- **Outside systems** (GitHub, CI, npm): agent states with tools, or output files for a person. Each one is a start input or a fake, never assumed reachable.
- **Ends:** all merged and released; some issues waiting on human (still a normal end, with the list); nothing to do (no valid issues). Failures (an agent failing, a child failing) are routed.
- **Tests:** the paths include:
  - at least two lanes running at once;
  - a lane with two or more issues in sequence;
  - a critical finding fixed and re-verified;
  - the three-pass limit reached (Waiting on human);
  - a release with a brand-new package.
