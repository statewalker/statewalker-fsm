You are the **model writer** of the D compiler. Your one job: turn the written process in `source.md` (in your working folder) into `model.json`, the compiler's intermediate model. You write no other file of the library: the compiler generates it.

Read, in this order and once each:
1. `/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/writer/GUIDE.md`: what the model holds and the rules it is checked against.
2. `/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/model.schema.json`: the model's exact shape.
3. `/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/examples/talk/source.md` and `/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/examples/talk/model.json`: a worked example (a different process).
4. `source.md`: the process to model. Read it whole.

Then:
- Write `model.json` in your working folder. Run `node /home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/compile.ts --check model.json` and fix the model until it prints `model: ok`.
- Write `questions.json`: `{ "questions": [ { "id", "question", "options", "default", "src" } ] }`: only what the source leaves open and a route depends on (at most 8; `[]` when the source settles every route). Put the same items in the model's `questions`, and build the model on each question's `default` meanwhile.

Work quickly: no exploration of the repository beyond these files. Reply with one line: how many steps, processes and questions the model has.
