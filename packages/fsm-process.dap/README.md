# @statewalker/fsm-process.dap

A [Debug Adapter Protocol](https://microsoft.github.io/debug-adapter-protocol/) adapter over the
FSM process engine API (`@statewalker/fsm-process.core`), so that VS Code and the other DAP clients
(Neovim's `nvim-dap`, Emacs' `dape`, Zed, …) debug process runs
([statewalker-root#646](https://github.com/statewalker/statewalker-root/issues/646)). It is thin:
every request is one or a few engine API calls, as the engine's own debugger makes them.

## Entries

| Entry | Holds | Runs on |
|---|---|---|
| `@statewalker/fsm-process.dap` | `DapSession` (one session over one run, transport-free), `serveDap(input, output, connector)` (a session over two byte streams), the framing (`encodeMessage`, `readMessages`), the breakpoint names (`parseFunctionBreakpoint`) | every runtime |
| `@statewalker/fsm-process.dap/node` | `nodeConnector()`: what `launch` and `attach` open | Node |
| bin `fsm-process-dap` | the stdio adapter: DAP on stdin and stdout, diagnostics on stderr | Node |

## How the engine shows in DAP

| DAP | The engine |
|---|---|
| thread | an instance of the run (`root`, `root.0`, …); `thread` events as instances start and end |
| stack frame | an active state of the instance, innermost first, named with its visit (`Review #2`) |
| source of a frame | the process's chart (`process.fsm.json`, read-only), the frame on its state's line |
| scope `Variables` | the instance's variables |
| scope `State data` | what the frame's state shows and asks (its views and requests) |
| `evaluate` | a CEL-subset expression (the breakpoint conditions' language) in the frame's instance |
| function breakpoint | a state, event, spawn or check breakpoint, by name (below) |
| data breakpoint | a `data` breakpoint on a variable of the instance's process |
| exception filter `check` | a breakpoint on any failed step check |
| `continue`, `pause` | Run control's continue and pause |
| `stepIn`, `next`, `stepOut` | a step `into`, `over`, `out` of the thread's instance (`singleThread`: only it moves) |
| `stepBack`, `reverseContinue` | a Debug session's cursor moved back through the history: it reads, fires nothing |
| `terminate` | cancel the run; `disconnect` (below) |

**Function breakpoint names** are `[<Process>/]<kind>:<name>`: `state:Review` (on entering
Review), `event:approved` (before the event commits), `spawn:Child` (`spawn:` any spawn),
`check:inputs` (`check:` any failed check), and `Expense/state:Review` only in instances of
`Expense`. A bare name is a state. Conditions are the engine's CEL subset, hit conditions `3`,
`>= 3`, `> 3`, `== 3`, `% 3`; one that does not compile comes back unverified with why.

**Behind the live edge** (after a step back), `stepIn`/`next`/`stepOut` move the cursor forward
the same ways and `continue` returns to the live edge; nothing fires until then.

**Custom requests**, for what DAP lacks (only a client written for them sends them):
`fsm/runControl` (the run's Run control), `fsm/history` (`since`, `limit`, `instance`: a page of
history entries), `fsm/cursor` (`stamp`, or `null` for the live edge), `fsm/force` (`event`,
`threadId` or `instance`, `facts`: commits an event no trigger proposed). The timeline and the run
tree stay in the engine's own debugger.

## Launch and attach

```jsonc
// launch: a Node host over `home` in the adapter's process; the run starts paused, so the
// breakpoints are armed before its first step, then goes on unless `stopOnEntry`.
{ "type": "fsm-process", "request": "launch", "home": ".fsm-process", "library": "processes",
  "process": "Expense", "parameters": { "who": "me" }, "runId": "r1", "stopOnEntry": true }

// attach to a run of an engine server (`serveEngine`): its WebSocket address
{ "type": "fsm-process", "request": "attach", "engine": "ws://127.0.0.1:8080/connect", "run": "r1" }

// attach to a stopped run of a home: opened by a Node host in the adapter's process
{ "type": "fsm-process", "request": "attach", "home": ".fsm-process", "run": "r1" }
```

`library` is built and published before the start when given (as `fsm-process build` does); the
home's published processes are used otherwise. Relative paths are read against the adapter's
working directory. Agent states run their scripted stand-ins.

**Disconnect** follows DAP: a launched run is terminated unless `terminateDebuggee: false`. An
attached run keeps running: the adapter removes its own breakpoints (other debuggers' stay) and
continues the run if it is paused, unless `suspendDebuggee: true`.

From a program, without stdio:

```ts
import { serveDap } from "@statewalker/fsm-process.dap";
import { nodeConnector } from "@statewalker/fsm-process.dap/node";

serveDap(socket, socket, nodeConnector({ actor: { kind: "person", id: "me" } }));
```

A connector of one's own (`{ launch(args), attach(args) }`, each resolving `{ api, run, close }`)
puts the adapter over any engine API: an in-process one (`createEngineApi(...).as(actor)`) or a
connection's (`connectEngineApi(port)`).

## Why it is the way it is

- **A thin adapter, not a second debugger.** The engine's debug operations are named after DAP
  where DAP has the concept (ADR `engine-api-and-ui-projection`), so each request maps to the
  engine API's calls; Run control is shared, so the adapter's breakpoints are merged with other
  debuggers' (its ids start with `dap-<session tag>-`) and every debugger sees its steps.
- **Hand-written protocol, no `@vscode/debugadapter`.** The adapter needs a few dozen lines of
  framing; the package depends only on the engine.
- **Launches start paused.** Otherwise the run's first steps commit before the IDE sends its
  breakpoints.

## What will surprise you

- **Source breakpoints are refused** (unverified, pointing at function breakpoints): the chart a
  frame shows is generated JSON, not the process's files.
- **`evaluate` speaks the CEL subset**, not JavaScript: `variables.n >= 3 && has(variables.done)`,
  no arithmetic.
- **A stop is told from the previous one by Run control's `stopped`** (reason, instance, time): a
  change of the held proposals alone does not report a new stop.
- **Setting breakpoints resets every breakpoint's hit count**, other debuggers' too: the engine
  API's `setBreakpoints` replaces the whole list and counts from zero, so a hit condition counts
  again from the adapter's last change (statewalker/statewalker-fsm#352).
