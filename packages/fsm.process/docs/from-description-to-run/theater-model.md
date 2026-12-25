# The theater model of a process

Turning a procedure, a runbook or an agent skill into an FSM process means deciding what the chart fixes and what it leaves to whoever does the work. This note reads that decision through the theater. Several design rules below came out of the analogy and hold up without it; each is given with its reason, and each theater term is tied to the `@statewalker/fsm.process` construct that implements it, or marked where none exists yet. The step-by-step method is in [README.md](README.md).

## Script, production, performance

A theater separates three things that software tends to merge.

1. **The script** is the play as a text: acts, scenes, entrances, exits, cues, and a list of the roles (the *dramatis personae*). Nobody is in it yet. In fsm.process this is the **definition**: `process.json`, `process.fsm.json` and the code beside them, built into a bundle with a definition hash. It can be versioned and validated before anything runs.
2. **The production** is one staging of the script. Casting binds real actors to the declared roles. Nothing has happened yet, but everything is bound. In fsm.process this is the **binding** the host supplies: its `AccessPolicy` (who may start, answer or cancel a run, and who holds which role), the agent runner and model, the answer stand-ins of a scripted run.
3. **The performance** is one run. A stage manager calls the cues, the actors play, and the evening leaves a record. In fsm.process this is the **instance**: one run, its checkpoints and its log. One definition may have many runs at once.

**Rehearsal** is not a fourth layer but a loop over performances: run a scene, judge it, run it again (below).

*Rule: validate the script and the production, not only the performance.* Most mistakes show before anything runs: an unreachable state, an event nobody routes, an ask nobody can answer.

## The core mapping

| Theater | Process | In fsm.process |
| --- | --- | --- |
| Play (text) | Process definition | the root state of `process.fsm.json` |
| Act | Composite state | a state with `transitions` and `states` |
| Scene | Leaf state, one bounded unit of work | a state with `events` |
| Scene order within an act | Transitions between siblings | `[from, event, to]` triples in the parent |
| Curtain up | Entering the first child | `["", "*", "First"]` |
| A scene ends, the act decides what follows | The child exits without knowing its siblings | `["Scene", "done", ""]` |
| A cue nobody on stage answers | Bubbling to the parent | an unhandled event goes to the parent state |
| Cue | Event | a leaf event, proposed by its trigger |
| Stage manager | The engine: calls cues, tracks position, performs nothing | the engine; handlers and triggers do the work |
| Who is on stage now | The active-state stack | the instance's active states |
| Set dressed before actors enter, struck after they leave | Entry outer to inner, exit inner to outer | handlers on entry; exit handlers and cleanups on exit |
| Dramatis personae | Roles declared on a state | `roles` on a state (descriptive; the engine does not check it) |
| Role | A named slot with obligations and rights | `addressee.roles` on an `asks` entry |
| Actor | Whoever fills a role at run time | an `Actor` (a person, an agent, autopilot) |
| Casting sheet | Role to actor, per production | the host's `AccessPolicy.hasRole(actor, role, run)` |
| Understudy | A fallback actor for a role | none yet |
| Props and set | The data the work reads and changes | `inputs` and `outputs` (files and variables) |
| Play within a play | A separate process the state starts | `spawns` and `ctx.spawn` |
| Messenger | A fact reported from elsewhere | `shared:/` data and `child:<instance>`, watched by triggers |
| Rehearsal | Retry and evaluation one level up | partly: loops in the chart, job recovery; no rehearsal process |
| Director | The judge of a scene's acceptance | none in the engine; a review step or an evaluation harness |
| Audience | An observer that can emit nothing | the run's event log, the explorer and debugger |

## Role, actor, initiator

A **role** is declared in the script and belongs to the process. It says what must be done and what is needed to do it. It never names anyone. An **actor** is bound in the production and belongs to nobody. One actor may play several roles; one role may be played by different actors in different productions. That late binding lets a person approve today and an agent tomorrow.

The **initiator** belongs to a transition, not to a state. In a script every line of a cue belongs to a character. Take a review scene: the Author and the Reviewer are both on stage, but only the Reviewer may say "approved". So a state has **participants** (the roles present during the scene) and its transitions have **initiators** (the roles allowed to end it). They are different sets.

In fsm.process the participants can be listed with `roles` on the state, as documentation. The initiator is enforced where an event is made from a person's answer: the ask carries `addressee: { kinds, roles }`, and when someone answers, the engine asks the host's policy whether that actor holds one of the roles. `ctx.form(id, { to })` narrows it to one actor, who must still hold the role. There is no field that names the initiator of a transition directly; the trigger that proposes the event reads an answer that only an admitted actor could give.

*Rule: put roles on asks, never names.* A process that names a person cannot be cast again; one whose asks name roles has the engine refuse any answer from outside the role.

## The canovaccio

Classical theater is a total order: the script fixes every line, so it has no real notion of a branch. The closer model is the *commedia dell'arte*. Its companies had stock roles with known repertoires, and for each play only a **canovaccio**: a scene outline pinned up backstage, giving entrances, exits and what each scene must achieve. The lines were improvised.

That is exactly a leaf state. The chart fixes how the scene is entered (the transition into it and its `inputs`), how it may end (its `events`, each one fact), what counts as done (its `outcome`, checked by its trigger), and what it may read and write (its `inputs` and `outputs`; an agent state gets back only its declared outputs). Inside those limits the executor, a person filling a form or an agent following a prompt, improvises.

**A process compiled from a skill is a canovaccio, not a transcript.** Writing the agent's every step into the chart gives a brittle transcript; writing only "do the task" gives a scene with no exit.

*Rule: specify a leaf's boundary, not its interior.* Entrance, exits, acceptance and data belong in the chart, because the engine can check them; the method belongs in the prompt or the form, where the executor reads it.

## One character, one scene

A character cannot be in two scenes at once. When a plot needs two things at the same time, a playwright has two options. Either the second thing happens off stage and is reported (the battles of Greek tragedy all arrive by messenger), or the stage is split and a second line of action runs with its own characters.

A process has the same two options and no third. Either the simultaneous thing is a fact from outside, which a trigger observes, or it is a second entity with its own process, started with `spawns`. A run that seems to need one entity in two states at once is evidence that there are two entities.

Likewise an actor's availability belongs to the production: "the reviewer is busy" is never a state of the review process.

*Rule: model concurrency as a second process.* A composite describes one entity's life at a finer grain; two things at once are two entities, each with its own instance (the Trip example runs two children at once).

## The play within a play

Scenes within an act belong to the same play: the same characters, one story told at two levels of detail. A play within a play is a different production, with its own cast, its own arc and its own ending, hosted for a while. In *Hamlet* the frame play only watches *The Mousetrap*.

So a composite state decomposes one entity's life, while a second entity is always a separate machine. In fsm.process a spawned child is its own process folder, with its own chart and parameters, and it runs as its own instance of the run. Modelling it as a nested composite works only until it must run beside its host or once per item. (The guest still leaves with its host: fsm.process cancels a child when the state that spawned it exits, so a child that must keep running is spawned by a state that lasts as long.)

*Rule: spawn, do not nest, whatever has its own end or exists once per item.* Its chart then stays its own, testable alone.

## The guest troupe

When you hire a company for the play within your play, you do not rewrite its script. You agree on an interface: when it comes on, and what it will have delivered when it comes off. Every way their play can end must be something yours can follow; what your next scene needs must be something their ending delivers; and neither play may be bent to fit the other.

In fsm.process the interface is concrete. The child's `parameters` schema is what it is given when it comes on; the validator checks that a spawn's parameters match it (B2). What comes back is only how it ended, its status and end event through `job:<key>` or `child:<instance>`; results travel through the run's shared data. The parent's chart must route every end the child can reach, `childFailed` included.

Cancellation follows the same contract. You cannot walk on stage and stop a guest troupe; you can only make something happen that their own script answers. When the spawning state exits, or the run is cancelled, the engine sends the child a `cancel` event. If the child's chart handles `cancel`, that is its own compensation scene. If it does not, the engine stops it: its children first, then its states exit innermost first, with their exit handlers and cleanups.

*Rule: give a child a contract, not instructions.* Its parameters, its ends and its answer to `cancel` are the whole relation.

## The messenger

The channel between processes is the messenger's report. First, a report is a **fact about a subject, not a message to a recipient**. The messenger announces that Thebes has fallen. He does not deliver a private note to one character; whoever has reason to care reacts. In fsm.process a trigger watches named data (`shared:/<path>`, `child:<instance>`, a file, a form) and proposes its event while a fact holds. The writer does not know who watches. One fact can serve several observers.

Second, **waiting for the messenger is a state**. A character waiting for a messenger who may never come is a scene that never ends. The playwright's answer is a clock: dawn breaks, the herald has not come, and the character acts anyway.

*Rule: every wait has a clock exit.* Give a waiting leaf `after`, `at` or a `timeout`, and give an ask a `deadline` with `onExpiry`, so that silence from outside is itself an event the chart routes.

## Rehearsal

Rehearsal has everything retry needs. The company re-enters a scene, resets to a known point and repeats until someone says stop. "From the top" is a full restart; "from Hamlet's entrance" is a restart at a checkpoint. But what loops is not the character. **Rehearsal is a process whose entity is the production**, and its leaf is roughly "run scene N and judge it". The director is the judge, the same shape as an evaluation loop for an agent.

**Restoring means putting the props back, not only the actors.** If a scene is re-entered while the evidence of its last success is still there, its exit fires again at once and the retry does nothing. In fsm.process this is concrete: a required output must change on a state's first visit, but on later visits it only has to exist, so a send-back loop accepts the last visit's file as it is. A loop that must demand a revision has to remove or mark the old evidence, or check something the revision alone can produce.

**Checkpoints are named, not arbitrary.** A director resumes from an entrance, never from a random instant. The natural restart points are state boundaries, resumed by running the entry handlers again, outer to inner. The engine already writes a checkpoint at every leaf entry and reloads from there, which is why handlers must be idempotent. It has no named rehearsal checkpoints a supervisor could restore to; that is open.

*Rule: a retry loop resets its evidence.* A back edge in the chart without a fresh fact to wait for is a loop that exits on the first pass.

## Games, for branching

A play is a total order, so it models branching badly. A game with many playthroughs is the definition and instance split with branching built in; quests are state machines with completion criteria. Games add two words: a **cutscene** is a stretch with one fixed exit, and whether a failure sends you to a checkpoint or ends the game is the difference between a retry loop and a terminal `failed`.

But a game has a player, a privileged actor the model never accounts for, and one global save with one clock; a process has neither. Use theater for roles, casting and the three layers; use games for branching and replay.

## Where the analogy stops

**Failure in the fiction is not failure of the fiction.** A character whose attempt fails is drama: scripted, with consequences the play follows. An actor who forgets a line is outside the script, handled by rehearsal beforehand or covered by the stage manager in the moment. A reviewer's `reject` is a failure in the fiction; an executor crash is not in the chart at all. The theater's answer is that it belongs to a process one level up, whose entity is the run.

fsm.process has parts of that level already. Job recovery policies (`retry`, `fail`, `ask`) decide what an interrupted job does after a crash; the engine's own events (`failed`, `timedOut`, `childFailed`, `cancel`) carry run-level failure into the chart; `run.cancel` and `run.terminate` stop a run from outside. What it does not have is a supervisory process with its own states (running, faulted, checkpointed, abandoned).

*Rule: keep infrastructure failure out of the domain chart.* Route the engine's events where the source says, but do not add a "crashed" event to every state.

**The off-stage world needs checkable evidence.** In a play the messenger's report is true because the playwright says so. In a process no author guarantees it. The analogy gives the channel, not the verification: a fact from outside must come with something the system can check unaided.

**The audience emits nothing.** A theater audience may see what no character sees; that is dramatic irony. It is an observer with full sight and no cues of its own. That is the shape of a monitor or a log. The person using a process is not the audience but a cast role, with asks. In fsm.process the run's event log, the explorer and the debugger are the audience's seat; there is no declaration of what a trace shows to whom.

**Agent scenes end in artifacts.** An agent's leaf whose only evidence is the agent saying it did the work has nothing to be checked against: the subject of the fact is the agent's own run. The remedy is always the same: the work produces an artifact (a file, a diff, a message sent, a row written), and the outcome is a fact about the artifact, which anyone can check later.

*Rule: an agent state declares an output and its trigger checks it.* fsm.process already leans this way: a leaf with a prompt must declare an output (P4), an agent fails when it leaves a required output unwritten, and the method asks each fact of an outcome to be checked by the trigger. Deliberation and a decision not to act still fit, if the artifact is the written reasoning or the recorded decision.

## Vocabulary

| Term | Meaning |
| --- | --- |
| Script | The process definition, with no one cast |
| Production | The host's binding of roles to actors for one deployment |
| Performance | One run of one instance |
| Canovaccio | A leaf state: fixed entrance, exits and acceptance, improvised interior |
| Dramatis personae | The roles a state lists |
| Initiator | The role allowed to produce a transition's event |
| Stage manager | The engine |
| Messenger | A fact about a subject, observed by triggers |
| Guest troupe | A child process with its own definition |
| Rehearsal | The retry and evaluation loop, run over the production |
| Director | The judge of a leaf's acceptance |
| Audience | An observer of the trace that emits nothing |
| Cutscene | A stretch with one fixed exit |

## Open questions

- **Initiators on transitions.** The engine enforces who may answer an ask, not who may produce an event. Whether a transition should name its initiating role, so the validator can check it against the ask, is undecided.
- **State `roles` in the engine.** Today the field is documentation. Checking that the host can cast every declared role before a run starts would make the production a checked layer.
- **Understudies.** Re-binding a role to another actor in the middle of a run is not modelled. A form bound with `to` to a person who has left the role cannot be answered; a deadline is the only way out.
- **The supervisory process.** A run-level machine (running, faulted, checkpointed, abandoned) is motivated but not designed.
- **Named checkpoints.** A restore point needs both the active states and the data the outcomes read. Its format, and who may restore to it, are not specified.
- **The audience.** Whether to declare what a trace exposes and to whom, or leave it to the host.
- **Rehearsal as dry run.** The scripted runs of the method are close to rehearsal; a judge that reads a scene's outputs against its outcome is not a part of the engine.
