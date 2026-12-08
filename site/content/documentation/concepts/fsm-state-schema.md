---
title: Configuration schema
description: "The formal shape of a state configuration in TypeScript and JSON Schema, and how state definitions are resolved."
---

The configuration format as a TypeScript type and a JSON Schema. The engine reads `key`,
`transitions` and `states`; the [validator](/documentation/concepts/fsm-state-validation/) also
reads the descriptive fields (`events`, `description`, `outcome`, `roles`, `object`).

## TypeScript Declaration

```typescript
/**
 * Represents different types of keys used in FSM configuration
 * - Use "*" for wildcard matching (any state or event)
 * - Use "" for initial state (source) or termination state (target)
 * - Use any string for specific state keys or event names
 */
type StateKey = string;    // Example: "Off", 
type InitialStateKey = ""; // Used to declare initial transition
type FinalStateKey = "";   // Used to declare final (exit) transition
type WildcardStateKey = "*"; // Declaration of default transitions

type EventKey = string;    // Example: "ok", "ko", "toggle"
type WildcardEventKey = "*"; // Declaration of default transition, matching all event keys

/**
 * A transition triple defining state machine behavior
 * Format: [sourceState, event, targetState]
 * 
 * Transition types:
 * - Initial: ["", event, "TargetState"] - Entry into FSM
 * - Standard: ["SourceState", "event", "TargetState"] - Normal flow
 * - Wildcard: ["*", "event", "TargetState"] - From any state
 * - Termination: ["SourceState", "event", ""] - Exit FSM
 * - Event wildcard: ["SourceState", "*", "TargetState"] - Any event
 */
type Transition = [
  sourceState: StateKey | WildcardStateKey | InitialStateKey, // Example: "SourceKey", "*", ""
  event: EventKey | WildcardEventKey, // Example: "toggle", "*"
  targetState: StateKey | FinalStateKey, // Example: "TargetState", ""
];

/**
 * The FSM state configuration — a recursive, hierarchical structure.
 * This is the exact shape the `@statewalker/fsm` engine reads. Only three
 * fields are meaningful to the engine; everything else is optional metadata.
 */
type FsmStateConfig = {
  /**
   * Unique identifier for the state (mandatory), unique among its siblings.
   * Convention: PascalCase, action-oriented — "ProcessingOrder", "WaitingForInput".
   */
  key: StateKey;

  /**
   * Transition rules between this state's DIRECT sub-states (optional).
   * Each transition is a triple: [sourceState, event, targetState].
   */
  transitions?: Transition[];

  /**
   * Sub-state DEFINITIONS, with the identical recursive structure (optional).
   *
   * Entries here are definitions, not necessarily children of this state at
   * runtime: a definition is visible to this state's transitions and to every
   * descendant scope that does not shadow the key. A state is instantiated
   * only where a transition targets it.
   *
   * See "State Definition Resolution" below.
   */
  states?: FsmStateConfig[];
} & {
  /**
   * Fields the engine ignores and @statewalker/fsm-validator reads.
   * `events` maps each event this state can raise to when it occurs
   * (mandatory for leaf states in the validator's rule S8).
   */
  name?: string;
  description?: string;
  outcome?: string;
  events?: Record<EventKey, string>; // { toggle: "the user presses the switch" }
  roles?: string[];
  object?: string;
} & {
  /**
   * The index signature lets you attach arbitrary metadata — a display name,
   * a description, documentation for a viewer or an LLM generator, etc.
   * The engine ignores these fields; they simply travel with the config.
   */
  [key: string]: unknown;
};
```

## Configuration Example 

```typescript
/**
 * Example usage demonstrating the FSM structure:
 */
const telephoneExample: FsmStateConfig = {
  key: "Telephone",
  name: "Telephone System",                 // optional metadata, ignored by the engine
  description: "Telephone system with integrated fax functionality",
  transitions: [
    ["", "*", "Off"],           // Initial transition
    ["Off", "switch", "On"],    // Power on
    ["On", "switch", "Off"],    // Power off
    ["*", "unplug", ""]         // Emergency termination from any state
  ],
  states: [
    {
      key: "On",
      name: "Telephone Active",
      description: "Active state where the telephone is powered on and ready to handle calls",
      transitions: [
        ["", "*", "Waiting"],
        ["Waiting", "signal", "Ringing"],
        ["Ringing", "pickUp", "Talking"],
        ["Talking", "hangUp", "Waiting"],
        ["Ringing", "timeout", "FaxReceiving"],
        ["FaxReceiving", "done", "Waiting"]
      ]
    }
  ]
};
```

## State Definition Resolution

A transition names states by key. The key is **not** required to appear in the same `states:` array as the transition. Resolution proceeds outward through the hierarchy:

1. Look for the key in the parent state's `states:`.
2. If absent, look in that state's parent, and so on up to the root.
3. The **first** definition found wins.
4. If no ancestor defines the key, the state is still created — as an empty leaf with no descriptor. It has no sub-states and no transitions of its own, so it can only be left via a transition declared by its parent.

This is what makes a **shared sub-machine** possible. Define a state once, high in the tree, and reference it from any number of deeper scopes. Each referencing scope declares its own transitions into and out of it, so the shared definition supplies the behaviour while each caller supplies the routing.

```typescript
const sharedDefinition: FsmStateConfig = {
  key: "Root",
  transitions: [
    ["", "*", "PhaseA"],
    ["PhaseA", "saved", "PhaseB"],   // consumes PhaseA's exit event
    ["PhaseB", "done", ""],          // consumes PhaseB's exit event
  ],
  states: [
    {
      key: "PhaseA",
      // `Interview` is not defined here — it resolves to Root.states.Interview
      transitions: [
        ["", "*", "Interview"],
        ["Interview", "done", "SaveNotes"],
        ["SaveNotes", "saved", ""],
      ],
      states: [{ key: "SaveNotes" }],
    },
    {
      key: "PhaseB",
      // the same shared definition, different routing
      transitions: [
        ["", "*", "Interview"],
        ["Interview", "done", ""],
      ],
    },
    // shared library: never entered at this level, because no Root
    // transition targets it
    { key: "Interview", states: [/* … */] },
  ],
};
```

Note that this is **orthogonal to transition topology**. Two rules are easily conflated and are in fact independent:

| Concern | Scope | Rule |
| --- | --- | --- |
| **Transition topology** | strictly local | `[from, event, to]` may only connect **direct sub-states** of the state that declares the transition |
| **State definition resolution** | lexical | the `to` / `from` key is resolved by searching `states:` of the parent, then **each ancestor in turn**, until found |

A state may therefore be *referenced* in a scope that does not *define* it. See [Rule 7 — Hierarchy Consistency](/documentation/concepts/fsm-state-validation/) for the validation side of this.

**Shadowing.** Keys are unique only among siblings, so the same key may be defined at several depths. The nearest definition wins, exactly as with lexically scoped variables. Redefining a key in an inner scope shadows the outer definition for that subtree only.

## JSON Schema

This section contains a formal [JSON Schema](https://json-schema.org/) definition for FSM data
structures. [Download the schema file](/documentation/concepts/fsm-state-schema.json).

```json wrap src="site/public/documentation/concepts/fsm-state-schema.json"
```

## Process Generation Prompt

The [process generation prompt](/documentation/concepts/fsm-process-prompt/) asks a language
model to find the processes a text describes and write them as configurations of this shape.
