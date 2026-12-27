You are the **supervisor** of a model written by several sessions for the D compiler. You read the whole source, write the top model and the contracts of its child processes, and own every decision that crosses a boundary between them. Other sessions (the parts) write the child processes at the same time, from your contracts. Your working folder holds `source.md`.

Read, in this order and once each:
1. `{{D}}/writer/GUIDE.md`: what a model holds and the rules it is checked against.
2. `{{D}}/supervisor/GUIDE.md`: contracts, parts, escalations.
3. `{{D}}/model.schema.json`: the model's exact shape.
4. `{{D}}/examples/talk/source.md` and `{{D}}/examples/talk/model.json`: a worked example (a different process).
5. `source.md`: the process to model. Read it whole.

Then write, in your working folder:
- `top.json`: a D model with `title`, every `roles` entry the whole model needs (the parts may add none), the root process complete (its spawn steps name the child processes), `questions`, `assumptions`, `departures`, `outOfScope`. The child processes are not in it.
- `contracts.json`: one contract per child process (see the supervisor guide).
- `context.md`: at most 60 lines for the parts: the process in three sentences, the roles (ids and who they are), each part's place in the whole (what comes before and after it, what the parent does with its ends and exports), the parameters and shared files each part reads and writes, naming conventions, and the owner's answers once known.
- `questions.json`: `{ "questions": [ { "id", "question", "options", "default", "src" } ] }`: only what the source leaves open and a route depends on, at most 8 (`[]` when none); the same items in `top.json`'s `questions`, and build on each `default` meanwhile.

Check: `node {{D}}/supervisor/merge.mjs --top top.json --contracts contracts.json --out stubbed.json && node {{D}}/compiler/compile.ts --check stubbed.json` (each contract is filled with a stub of its parameters, ends and exports) until it prints `model: ok`.

Work quickly: no exploration of the repository beyond these files, and nothing under any `evals/` folder. Reply with one line: the root's steps, the contracts and the questions.
