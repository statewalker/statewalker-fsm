# FSM process engine

The language of the process engine built on `@statewalker/fsm`: processes as hierarchical state
machines, run with their history, debugged, and answered by people and agents. Decided in
[What are the process engine's terms?](https://github.com/statewalker/statewalker-root/issues/587).
Documents outside this project write **FSM process** for a process, because the root uses
"process" for its `process` subject and for operating-system processes.

## Processes and runs

**Process**:
An authored definition: a chart of states with the state handlers, triggers and prompts that give
it behaviour.
_Avoid_: definition (alone), workflow, process package, model

**Run**:
One execution of a process, with its own run data and run history.
_Avoid_: process (for an execution), execution, session, workspace

**Instance**:
One running state machine inside a run: the run's root instance, or a child instance. What
`@statewalker/fsm` calls an `FsmProcess` is an instance.
_Avoid_: process (for a machine), worker

**Sub-process**:
A process that a state of another process spawns, by name and with parameters; it is a process of
the same library and the same format, not a part of its parent.
_Avoid_: nested process, child process (for the definition)

**Process library**:
The folder holding every process side by side, one folder each, all in the same format.
_Avoid_: catalog, registry, repository (for the folder)

**Manifest**:
A process's `process.json`: its name, version, description and the JSON Schema of its parameters;
in a process bundle, also the bundle format version.

**Parameters**:
The values a parent passes when it spawns a sub-process, checked against the sub-process's
manifest and given to each child instance as initial variables.
_Avoid_: arguments, inputs (for these values)

**Process bundle**:
The built form of one process: its manifest, its chart, its prompts and one module with its code,
which the engine loads.
_Avoid_: package (for the bundle), artifact

**Definition hash**:
The content hash of a process bundle; a run pins, when it starts, the definition hashes of its root
process and of every process reachable from the root by spawning.
_Avoid_: version (for the hash), revision

**Child instance**:
An instance of a sub-process, spawned by a state for one item; the children of a state run in
parallel, up to the state's concurrency limit, and stop when the state exits.
_Avoid_: worker, child run

**Item**:
The piece of run data one child instance works on.

**Run data**:
What a run reads and writes: each instance's own files and variables, each child instance's item,
and the run's shared data.
_Avoid_: world, workspace, context

**Shared data**:
The files of a run that every instance of the run may read and write, changed only by versioned
writes.
_Avoid_: global data, world

## States and steps

**State**:
A node of a process's chart, either a **composite** (it holds states) or a **leaf**.
_Avoid_: stage, step, level, node (for the chart's states)

**Visit**:
One entry into a state; a loop revisits a state, and visits are counted.
_Avoid_: attempt (for the count of entries)

**Step**:
One committed event in a run's history, numbered from the start of the run.
_Avoid_: stage, commit (for the history entry)

**Step record**:
What a step leaves behind: the leaf's checked inputs, an agent state's prompt and its agent's
output, the input requests and their answers, the result, the changes and the event.
_Avoid_: stage record

## Behaviour

**State handler**:
Code attached to a state that starts when the state is entered and stops when it is exited.
_Avoid_: handler (alone), action (for the code)

**Layer**:
A named, switchable set of state handlers, such as actions, UI, autopilot, agent, viz, recorder
and snapshot.
_Avoid_: plugin, handler set

**Trigger**:
The state handler that decides which event leaves a leaf, with its facts.

**Facts**:
The evidence a trigger gives for the event it proposes.
_Avoid_: reason (for the evidence), observations

**Proposal**:
An event a trigger offers before it reaches the instance.

**Gate**:
The single point where a proposal is held, stepped, forced or broken on, and then committed to the
instance.
_Avoid_: event gate (for step checks)

**Commit**:
Handing a proposal through the gate to the instance, which then moves.

**Forced event**:
An event committed by a debugger or a person without a trigger proposing it.

**Step checks**:
The checks the engine makes around a leaf's work or a spawn: required inputs present, declared
outputs changed, only declared events proposed, children within the spawn limit; a failed check routes the run to its failure state.
_Avoid_: gate (for these checks), validation (for the run-time checks)

## History

**Run history**:
The ordered entries of a run (start, steps, writes, input requests, answers, end), kept in its log
chunks and its run repository.
_Avoid_: journal, execution log, dumps (for the history as a whole)

**Run repository**:
The git repository a run's folder is: one per root process's run, holding every instance's
folder and the shared data, saved as a whole by run commits.
_Avoid_: workspace, repo (for the run's storage)

**Instance folder**:
The subfolder of a run repository that one instance owns, laid out alike for the root instance and
every child instance: its log chunks, its snapshot and its own data files.

**Log chunk**:
One file of an instance's log, named by the stamp of its first entry; each run commit closes the
current chunks and new entries start new ones.
_Avoid_: journal, log file (for one chunk)

**Stamp**:
The id of a history entry, unique and ordered across the run and taken from the time the entry
was written, so a reader can continue right after any entry; a step's stamp is not its step number.
_Avoid_: timestamp (for the id), sequence number (for the stamp)

**Log timeout**:
The longest time log entries wait before a run commit saves them when no data file has changed.

**Run commit**:
A commit of the run repository, saving every instance's snapshot, data files and closed log chunks;
made when data files change or when the log timeout passes.
_Avoid_: commit (alone: the gate's Commit), checkpoint

**Snapshot**:
An instance's state after a step: its active path (its active states), counters, variables and state data.
_Avoid_: dump, state (for the whole saved state)

**Restore**:
Rebuilding a run at any moment of its history: the last run commit before it, then its logged entries
replayed up to that moment.
_Avoid_: resume (for the rebuild), checkout

**Replay**:
Re-executing a run from a snapshot, feeding back its recorded writes and non-deterministic
results (agent outputs, answers, timer times) instead of producing them again.
_Avoid_: restore, rerun

**Alternative**:
A run branched from a moment of another run, as a branch of its run repository, with other
inputs, answerers, live agents or process.
_Avoid_: branch (for the run), fork

**Pinned closure**:
The definition hashes a run executes; it changes only by a migration.
_Avoid_: deployed version, current version

**Migration**:
Carrying a whole run, on request and at a quiet point between steps, from its pinned closure to
changed processes; recorded as one history entry with a full snapshot.
_Avoid_: upgrade, patch

**Migration script**:
The process author's code that carries a run from one version of a process to the next, renaming
states and events and changing data.
_Avoid_: upgrade script

**Automatic remap**:
Moving an active leaf whose key appears once in the changed process to that place, when no
migration script placed it.
_Avoid_: auto-migration

**Dry run**:
A migration tried on a copy of the run, reporting what would change and what is wrong, before the
migration may be applied.
_Avoid_: preview, simulation

**Continuation**:
A run carried on as a new run from its final snapshot and data, on the same pinned closure, the two
linked both ways; how a process that loops for months keeps each run's history bounded.
_Avoid_: compaction, squash, continue-as-new (for the term)

**Frozen instance**:
A finished instance: its final snapshot written and its log chunks closed, never rewritten again.
_Avoid_: archived instance, closed instance

**Archive**:
A finished run moved by the host off the store where live runs are kept, and brought back on
request.
_Avoid_: backup, compaction

**Spawn limit**:
The most child instances a spawning state, or a whole run, may have; spawning past it is a failed
step check.
_Avoid_: quota, cap (for this limit)

**Concurrency limit**:
The most children of one spawning state that run at once; the others wait their turn in spawn
order.
_Avoid_: throttle, parallelism (for the limit)

## People and agents

**State data**:
The view objects an active state publishes on entry and removes on exit: what it shows people and
what it asks of them; stored in the snapshot, so a restored state shows the same thing again, in
any number of clients at once. View object, field and action are `@statewalker/shared-views` terms.
_Avoid_: form, surface, widget (for the data)

**Input request**:
A view object of state data that asks for something: a JSON Schema of the answer inside the
engine's envelope (id, kind, message, default, display blocks, addressee, deadline and what happens
when it passes, status, answer, who answered and when).
_Avoid_: ask, stop, prompt (for the request), form

**Request kind**:
The shape of an input request, which tells views how to show it: questions, approval, choice,
files, or edit-document.
_Avoid_: request type, form type

**Display block**:
A piece of what state data shows: markdown, progress, a file, or a citation.
_Avoid_: widget, card (for the block)

**Write**:
A change a client or an instance makes to a field of state data or of shared data; the field's
policy decides whether the last writer wins or the first write against a version, and a refused
write goes back only to its writer.
_Avoid_: submit (for the change), patch, update

**Answerer**:
Whoever answers an input request: a person, an answerer agent, or the autopilot.
_Avoid_: provider, input provider

**Answer**:
The first accepted write that accepts an input request, carrying the value.
_Avoid_: input response, reply

**Decline**:
The first accepted write that turns an input request down, carrying a reason; it ends the request
as an answer does.
_Avoid_: reject, refuse, cancel (for the answerer's act)

**Autopilot**:
The scripted answerer that acts through the same actions a person would.

**Action**:
A named operation a view or an answerer runs on state data, such as a submit; a `@statewalker/shared-views`
action of the view object.
_Avoid_: intent, command (the root's Command)

**Agent state**:
A state whose work an agent does from the state's prompt; a process needs none, since state
handlers alone can show state data and take answers to input requests.
_Avoid_: agent session, agent stage

**Agent adapter**:
The port that runs an agent state's agent; its adapters are a harness session, a command-line
agent, an agent framework's agent (such as Flue), or a scripted stand-in.
_Avoid_: agent CLI (for the port), agent layer (for the port)

**Agent call**:
One invocation of an agent adapter for an agent state: its prompt, the tool set defined for the call, and
its result, recorded so replay never calls the agent again.
_Avoid_: LLM call, agent run (Run is the engine's)

**Engine tool**:
A tool the engine itself can offer an agent call, such as asking a person through an input request
or reading run data; a call gets only the tools its tool set lists.
_Avoid_: built-in tool, process tool

**Tool set**:
The tools listed for one agent call: engine tools, the host's tools and the agent's own, as the
state or process defines them.
_Avoid_: toolbox, allowed tools (for the whole set)

**Answerer agent**:
An agent that answers an input request in someone's place, reading and writing it through the
client protocol as a person would.
_Avoid_: agent state (for the answerer), bot

**Scripted stand-in**:
A function that plays an agent call's part with fixed results, for tests and offline runs; the
scripted answerer is the autopilot.
_Avoid_: mock agent, fake agent

## Time and ending

**Timer**:
A stored, pending firing of an event at an absolute time, armed by a state and dropped when that
state exits; a timer that comes due fires like any other event, late if nothing was running.
_Avoid_: sleep, delay, scheduled callback

**Deadline**:
The timer of an input request; when it passes, the request expires or is answered with its default.
_Avoid_: timeout (for a request), due date

**Clock**:
Where the engine reads the current time and is woken for the earliest timer; what it gives is
recorded, so replay never waits.
_Avoid_: scheduler, timer service

**Cancel**:
Ending a run or an instance gracefully on request: the active path may handle it, otherwise its
states exit innermost first, children before their parent, and it ends cancelled.
_Avoid_: abort, stop (for ending a run)

**Terminate**:
Ending a run or an instance at once, without running any exits; it ends terminated.
_Avoid_: kill, abort

**Grace period**:
How long a cancel may take before it becomes a terminate.
_Avoid_: cancel timeout

## Access

**Actor**:
Who performs an act on the engine: a person, an agent or a service, as the host identifies it;
every accepted act is recorded with its actor, and an answer
records its answerer's actor.
_Avoid_: user, principal (for the one acting)

**Act**:
One of the operations the engine checks before doing it: publishing process bundles, starting a
process, reading, answering, debugging, controlling, changing, restoring, migrating, cancelling or
terminating a run.
_Avoid_: permission (for the operation), action (a view object's operation)

**Access policy**:
The host's answer to whether an actor may perform an act on a host, a process or a run, and
whether the actor holds a role a request is addressed to; the engine owns no users or roles.
_Avoid_: ACL, permission system

**Owner**:
The actor who started a run, offered to the access policy as an attribute of the run.
_Avoid_: creator, initiator

## Files

**Run URI**:
A `run:` name of a file in a run repository, `run:<instance path>/<file path>`, read at the latest
run commit or, with `?at=<stamp>`, as it was at that history entry; it never names anything outside
the run.
_Avoid_: file URL, path (alone)

**File reference**:
A file's run URI with its name, size, type and hash, which is all a surface, an answer or a display
block holds of a file.
_Avoid_: attachment, asset

**Upload**:
A file a client sends for an input request, held outside the run repository until an accepted answer
names it and it is committed with the answer step; one no accepted answer names expires.
_Avoid_: attachment, draft file

**Transfer stream**:
The byte stream of one download or one upload, opened beside the A2UI messages on the same
connection; file bytes never travel in A2UI messages.
_Avoid_: blob (git's word), file channel

**Upload check**:
A host's check of an upload's bytes (a virus scan, for example), run before the upload is accepted,
which may refuse it.
_Avoid_: scanner (for the check), validator

## Hosts

**Host**:
What runs the engine and gives it its ports: a Node process, a page's Worker, or a Durable Object
on workerd, CellB or CellD.
_Avoid_: server (for the host), environment, platform (for the host)

**Port**:
An interface the engine needs from its host: run store, clock, process loader and access policy
(required); agent adapter, upload check, notifier and connector (optional).
_Avoid_: plugin, service (for a port), binding (the platform's word)

**Adapter**:
One runtime's implementation of a port; every adapter passes its port suite.
_Avoid_: driver, provider

**Run store**:
The port where a host keeps its run repositories, the staged uploads and the run index: a FilesApi
on Node and in the browser, each run's Durable Object storage on workerd.
_Avoid_: database, persistence (for the port)

**Process loader**:
The port that turns a process bundle, named by its definition hash, into its modules: `import()` on
Node and in the browser, a Worker Loader on workerd.
_Avoid_: module loader, registry

**Connector**:
The optional port through which a host hands the engine each client's connection, as a MessagePort
or a Duplex, so the engine serves A2UI and the engine API on it; in-process clients need none.
_Avoid_: connection (a client's link), transport (for the port)

**Run index**:
The engine's record of every run (status, pinned closure, owner, open input requests), which answers
lists of runs: one small file per run in the run store, rewritten at each run commit, or the run
directory on workerd.
_Avoid_: run database, registry

**Run directory**:
The run index on workerd: one Durable Object per host keeping the records of the runs, each of which
is its own Durable Object.
_Avoid_: run registry, catalog

**Run lock**:
What makes one engine at a time advance a run: the run's Durable Object, a renewed lease file on
Node, or a Web Lock in the browser; an engine that finds a run locked may read it, never advance it.
_Avoid_: owner (the actor who started the run), mutex

**Notifier**:
The optional port that tells an addressee an input request is waiting or its deadline is near
(email, chat, push).
_Avoid_: answerer channel, alerting

## Testing and releases

**Conformance suite**:
The engine's runtime-neutral tests, exported with the engine so each runtime runs them with its own
runner: the engine scenarios and the port suites.
_Avoid_: test kit, compliance tests

**Engine scenario**:
One test of the conformance suite: a process folder, a script of client acts and the results
expected (active paths, history entries, surfaces, refusals), run with a test clock and scripted
stand-ins against any set of adapters.
_Avoid_: test case (alone), fixture (for the scenario)

**Port suite**:
The tests one port's adapters must pass on their runtime.
_Avoid_: adapter tests, contract tests

**Publish**:
To add built process bundles, addressed by their definition hashes, to a host; publishing only ever
adds, so runs keep their pinned closures.
_Avoid_: deploy, install (for bundles)

**Layout version**:
The version of a run repository's layout, kept in the run's `run.json`; the engine brings an older
layout up to date on load (not a migration: the pinned closure is unchanged) and refuses an unknown
one.
_Avoid_: schema version, format (alone)

**Bundle format version**:
The version of the process bundle format, which the build writes into the manifest of each process
bundle; the engine refuses an unknown one.
_Avoid_: bundle version (a bundle is named by its definition hash)

## Words this project does not use

Root and harness terms keep their meanings elsewhere, so the engine never uses them for its own
concepts: **Task**, **Job**, **Handler** (alone), **Script** (for a process's code) and **Session** (alone; a debug session is a debugger's, as DAP names it).

## Clients

**Client**:
Anything connected to a run: a browser or mobile view, a CLI, an agent, a debugger.
_Avoid_: viewer, frontend, UI (for the connected party)

**Engine API**:
The observable engine objects (runs, instances, state data, history, files, the debug objects) and
their operations, offered in process and over a connection to programs that inspect or control
the engine: the DAP adapter, an agent's debugging tools, scripts.
_Avoid_: debug protocol (for the whole API), backend API

**Client protocol**:
The A2UI profile of `@statewalker/shared-views` above the engine API, the only wire to UI clients:
each view object a surface, its changes data-model updates, writes and actions back. Whoever
answers an input request, person or agent, answers through it.
_Avoid_: view protocol, debug protocol (for the UI wire)

**Observed object**:
A run's status and instances, an instance's active states and status, or an active state's state
data, each published to clients as a view object with an address and a version.
_Avoid_: model, resource, entity

**Scope**:
What a client subscribes to: a whole run, one instance with its children, or one active state of
an instance.
_Avoid_: topic, channel, subscription (for what is followed)

**Writable field**:
A field of state data that clients may write, with the JSON Schema of the values it accepts and its
policy; the field an input request's answer is written to is one.
_Avoid_: input (for the field), editable field

## Debugging

**Debug session**:
One debugger's view of a run: its cursor, focused instance or process, watches and history window;
seen only by that debugger.
_Avoid_: debugger (for the session), inspector

**Run control**:
The run's shared debugging state: running or paused, its breakpoints and held events, with the
actions continue, pause, step and force; every attached debugger sees why the run stopped.
_Avoid_: debug session (for the shared part)

**Breakpoint**:
A condition that pauses a run: on entering a state, on an event, on spawning a child process, on a
change of a data key, or on a failed step check; scoped to a process by name, with an
optional condition and hit count.
_Avoid_: stop, trap

**Held event**:
A proposal waiting at the gate of a paused run.
_Avoid_: pending event, queued event

**Cursor**:
The step a debug session is looking at; moving it only reads the run history.
_Avoid_: position, playhead, frame

**Watch**:
An expression a debug session evaluates against the data at its cursor.
_Avoid_: probe, expression (alone)

**Token move**:
A debugger's change that makes a chosen state active; recorded in the run history with its actor,
as forced events and data edits are.
_Avoid_: jump, goto, set state

**Restart from here**:
The action that starts an alternative at the cursor's step; the run itself never rewinds.
_Avoid_: rewind, step back (for changing the run)

**History query**:
A read-only question over the run history as facts, such as which steps entered a state or which
instances were alive at a stamp, asked by debuggers and agents.
_Avoid_: search, filter (for the question)

**Timeline**:
The instances of a run and their states over time, one track per instance, up to the cursor.
_Avoid_: flame chart (for the view's content), lanes

**Run tree**:
Every instance of a run with its states, the active path of each marked; where a debugger picks
what to look at.
_Avoid_: call stack, stack

**State chart**:
The sub-states of one state and their transitions, with a token for each active instance.
_Avoid_: diagram, graph (for one state's chart)

**Token**:
An instance's position on a state chart: the sub-state it is in.
_Avoid_: marker, cursor (for the position on a chart)

Debuggers do not use DAP's **stack** and **frame** for the engine's own concepts: an instance's
active states are its active path.
