---
title: States, events and transitions
description: "The model of hierarchical finite state machines: states, transitions, events, initial and final transitions, and wildcards."
---

A hierarchical state machine describes a process as states, events and the transitions between
them. States can nest. A transition names a source state, an event and a target state.

## States

States represent the possible phases within a process or lifecycle stages. In StateWalker, states are hierarchical -- transitions between sub-states are defined *only* in their direct parent state. 

All states have exactly the same structure as their parents and children with the following three fields:
* `key` (mandatory): The unique key (name) of the state.
* `transitions` (optional): An array of triples, defining the source state, event, and the target state. The `*` symbol used for wildcard states or events.
* `states` (optional): a list of sub-state *definitions*; each has exactly the same structure with `key`, `transitions` and optional `states` fields. A definition here is visible to this state's transitions **and to every descendant scope that does not redefine the key**, so a sub-machine can be defined once and referenced from several places — see [State Definition Resolution](/documentation/concepts/fsm-state-schema/).

The [configuration schema](/documentation/concepts/fsm-state-schema/) gives the format as a TypeScript type and a JSON Schema.

### State Examples

The example below illustrates how to describe the behavior of an old telephone with an integrated fax machine:
```yaml
- key: Telephone
  transitions:
  - ["", "*", "Off"]
  - ["Off", "switch", "On"]
  - ["On", "switch", "Off"]
  - ["*", "unplug", ""]
  states:
  - key: On
    transitions:
    - ["", "*", "Waiting"]
    - ["Waiting", "signal", "Ringing"]
    - ["Ringing", "pickUp", "Talking"]
    - ["Talking", "hangUp", "Waiting"]
    - ["Ringing", "timeout", "FaxReceiving"]
    - ["FaxReceiving", "done", "Waiting"]
```

<details>
<summary style="cursor: pointer;">Textual process description</summary>

The phone starts `Off`; `switch` toggles it. `unplug` from anywhere ends the machine. When `On`,
it waits for a `signal` and rings. Picking up (`pickUp`) goes to `Talking`, and `hangUp` ends the
call; if nobody picks up, `timeout` receives a fax, and `done` goes back to `Waiting`.

</details>

---

## Transitions

Transitions define the conditions under which the FSM moves from one state to another. Each transition specifies:
- **Source State:** The current state of the machine.
- **Event:** The trigger for the transition.
- **Target State:** The resulting state after the transition.

Configuration for transitions contains triples of string keys: <br />
`SourceStateKey -eventKey-> TargetStateKey`

> Note: it is important to highlight that transitions are possible *only between direct sub-states* of the parent state.

Syntax:
```yaml
transitions:
  - ["Start", "begin", "Processing"]
  - ["Processing", "complete", "Completed"]
```

Special cases:
- Use `"*"` to indicate a wildcard state or event. See the "[Wildcards](#wildcards)" section.
- Use an empty string (`""`) for the initial state or to signify no source/target. See the 
"[Transitions: Initial State](#transitions-initial-state)" and "[Transition: Termination State](#transitions-termination-state)" sections.

### Transitions: Events

Events are the triggers that cause transitions between states. 

Example:
```yaml
transitions:
  - ["Start", "initialize", "Processing"]
  - ["Processing", "error", "ErrorState"]
```

### Transitions: Initial State

The initial state is where the FSM begins its execution. It is specified using an empty source state (`""`) and a wildcard event (`"*"`) in a transition — the wildcard lets the machine descend into the initial state on whatever event caused entry (not only the empty event).

Example:
```yaml
transitions:
  - ["", "*", "InitialState"]
```

### Transitions: Termination State

A transition to an empty state (`""`) explicitly defines exit condition for the current state:

Examples: 

Exit from the `EditingReview` substates on `done` event:
```yaml
transitions: 
  - ["EditingReview", "done", ""]
```

Exit from all substates on `exit` event:
```yaml
transitions: 
  - ["*", "exit", ""]
```
Here we are using a *wildcard* mask (`"*"`) to match all substate. 

## Wildcards

Wildcards (`"*"`) for states and events simplify transitions definitions.
* State Wildcard: `"*"` for transitions from any state define always active transitions, regardless of the current state. Useful for handling common scenarios like errors or resets.
* Event Wildcard: `"*"` for responding to any event.

```yaml
transitions:
  - ["*", "error", "HandleError"]
  - ["*", "reset", "Start"]
```

Example of a transition to occur on any event:
```yaml
transitions:
  - ["ErrorState", "*", "Completed"]
```
