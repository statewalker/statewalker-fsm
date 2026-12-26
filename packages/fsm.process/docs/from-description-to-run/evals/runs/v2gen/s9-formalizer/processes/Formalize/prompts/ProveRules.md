Test every rule table in `<workFolder>/library/` (`workFolder` by `read_data`). The engine's
command line at `engineCli` may be used to evaluate rules, on scratch copies inside the work
folder only. Change nothing in the library or the tool.

For each table, choose sample inputs that reach each rule, each boundary and the case no rule
takes. Check that:

- the same data always produces the same event (`deterministic`);
- every event a transition of that state needs can be produced by some input (`producible`).

`designPhases` lists the ids of the phases in `<workFolder>/design/top-level.json`, the designed
top level.

`ruleTables` gets one `{ table, phase, deterministic, producible }` per table: `table` is the
process and state, `phase` the id in `designPhases` of the phase whose design holds it (for a
table of a child process, the phase that starts that process). A process, composite or state name
of the written library is not a phase id: a rule fault is sent back to the design by this id.

Return `event`: `rulesPassed` when every table holds both, else `ruleFault`. For a fault, set
`faultPhase` to the `phase` id of one failing table, and put in `proveReason` the failing tables, the
sample inputs, the event produced and the event expected.

## How the previous visit ended

When this step was sent back, change only what the reason names.

Done when every rule table of the library has been tried with sample inputs.
