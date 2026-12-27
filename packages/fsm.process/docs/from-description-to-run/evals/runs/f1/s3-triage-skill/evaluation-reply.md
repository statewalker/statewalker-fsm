The Formalize3 output for `s3-triage-skill` scores **23 / 24**, and the real-agent run (C9) **passes**. I changed nothing in the repository except adding `evaluation.md` and `evaluation.json` to the work folder.

```json
{ "scenario": "s3-triage-skill", "iteration": "f1",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "pass" }
```

- **Reruns:** all 78 scripted paths pass on two fresh copies. The copies match in ends, routes, visits, children, files and variables.
- **C9:** `real-settle-settled` ended `readyForAgent` in 1 min 24 s, with seven agent states run by real agents. They reproduced the bug and wrote a sound brief. Eight agent states, including Grill, have not been run by a real agent.
- **C4 lost a point:** the root has 26 direct children and only one composite, and some agent prompts contain wrong instructions.

## Three findings that matter most
None of the findings is about the skill's own files; these three are in Formalize3 or in the model it was given.

1. **Prompts name events that don't exist.** The compiler renames some events but not in the briefs. `Interpret.md` says to claim `mappingMissing` or `notUnderstood`, and `ReadItem.md` says `itemNotFound`, while the declared events are `setupNeeded` and `unmatched`. A real agent recovered from this in my one probe of it.
2. **Prompts point to the wrong place for the tracker.** Five prompts say `gh` works "on the resource the start parameter `guidesDir` names", but that folder only holds the two guides.
3. **Test requests contradict their routes.** Every path starts with "Let's look at #42", yet in 44 of the 78 scripted paths Interpret reads it as something else, such as a direct move. They pass only because the stand-ins ignore the request.

The fake tracker also always reads back `ready-for-agent` and open after a label change. From reading the fixture, that is the only triage state a real agent could confirm.

## What the model could not express
- **Override at any time:** the maintainer can override only at a form or with a new request.
- **Oldest first, external PRs only:** the agent is asked for this, but nothing checks it.
- **Return from `needs-info`:** this needs a new run; nothing wakes the process when the reporter replies.
- **Rejection file:** the rule checks the form of the `.out-of-scope/` path, not that the file exists. The session did not record this gap.

## Top three changes to Formalize3
1. **`formalize3/compiler/model.ts`** (`normalizeEvents`): rename events in the briefs too, and report any brief that names an undeclared event.
2. **`formalize3/model.schema.json`**, with `compiler/artifacts.ts:98`: separate the parameter that places the fake's files from the one that names the real resource.
3. **`formalize3/compiler/chart.ts`**: keep a phase whose steps all write one shared output. The compiler dissolved the model's `Compose` phase, so this is the change most likely to raise C4.

One of my extra probes ("Let's look at #999") reached outside the sandbox. The fake `gh` did not know that item, so the agent called the real GitHub CLI. It made only read requests, which were refused with a 403, but the runner should keep the real CLI out of an agent's reach.
