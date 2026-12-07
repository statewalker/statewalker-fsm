---
title: Validation rules
description: "Rules and checklists for validating hierarchical state machine configurations."
---

:::note[See also]
- [FSM Main Concepts](/documentation/concepts/) -- description of main concepts for Hierarchical Finite State Machines
- [TypeScript / JSON Schema](/documentation/concepts/fsm-state-schema/) -- formal process definitions
- [Naming Conventions](/documentation/concepts/naming-conventions/) -- guidelines how to declare states
:::

To ensure that FSM state definitions are correct, valid, and executable, all HFSM configurations must comply with the following formalized validation rules:

## 1. Initial Transition Rule
**Rule**: Every state that declares `states:` **must** include an initial transition: `["", "*", <InitialSubState>]`.

**Validation**: Composite states require explicit initial transitions to define entry behavior. Like any transition key, the initial target is resolved up the ancestor chain, so it may name a shared definition rather than one of this state's own `states:`.

**CORRECT:**
```yaml
key: Light
transitions:
  - ["", "*", Off]  # Required initial transition
  - [Off, toggle, On]
  - [On, toggle, Off]
states:
  - key: Off
    description: Light is turned off
    events: [toggle]
  - key: On
    description: Light is turned on
    events: [toggle]
```

**INCORRECT:**
```yaml
key: Light
transitions:
  - [Off, toggle, On]  # Missing initial transition
states:
  - key: Off
  - key: On
```

## 2. Parent-Level Transition Declaration
**Rule**: All transitions between **sibling states** must be declared in their **parent** `transitions:` block.

**Validation**: Sibling-to-sibling transitions must not be placed inside child states.

**Shared definitions.** This does not apply to a state that enters, as its own initial sub-state, a key it does not define. "Child `A` routes to its sibling `B`" and "child `A` instantiates the shared definition `B` that happens to sit beside it" are the same structure, and the engine always does the second: a transition declared by `A` resolves `B` up the ancestor chain and makes it a child of `A`, never a jump to `A`'s sibling. Once a state has begun borrowing a definition, its transitions describe that sub-machine.

**CORRECT:**
```yaml
key: Light
transitions:
  - ["", "*", Off]
  - [Off, toggle, On]    # Declared at parent level
  - [On, toggle, Off]    # Declared at parent level
states:
  - key: Off
    description: Light is turned off
    events: [toggle]
  - key: On
    description: Light is turned on
    events: [toggle]
```

**INCORRECT:**
```yaml
key: Light
states:
  - key: Off
    transitions:
      - [Off, toggle, On]  # AVOID: Should be at parent level
  - key: On
```

## 3. Exit Transition Handling
**Rule**: Use `[SomeState, <event>, ""]` to represent **termination** (exit) of the current parent scope.

**Validation**: Sub-state exit events must be captured and handled by the parent state.

**Example**:
```yaml
key: TicketFlow
transitions:
  - ["", "*", Handle]
  - [Handle, resolved, Closed]   # Parent handles exit event from sub-state
  - [Closed, done, ""]
states:
  - key: Handle
    description: Handle the support ticket
    transitions:
      - ["", "*", Diagnose]
      - [Diagnose, notResolved, Escalate]
      - [Diagnose, resolved, ""]     # Sub-state exits to parent
      - [Escalate, resolved, ""]
    states:
      - key: Diagnose
        description: Identify the issue
        events: [resolved, notResolved]
      - key: Escalate
        description: Escalate to L2
        events: [resolved]
  - key: Closed
    description: Ticket is closed
    events: [done]
```

## 4. Reachability Requirement
**Rule**: Every state must be reachable from its parent via some chain of transitions starting at the parent's initial transition.

**Validation**: Check that all defined states can be reached through valid transition paths.

**Shared definitions.** Check reachability at the **instantiation site**, not the definition site. A state definition that no sibling-level transition targets is not an error when it is referenced from a descendant scope; it is a shared definition (see [State Definition Resolution](/documentation/concepts/fsm-state-schema/)). A definition referenced from **nowhere** is dead and should be reported.

## 5. Dead-End Prevention
**Rule**: Non-final states should have at least one outgoing transition defined at the appropriate parent level.

**Validation**: States must have exit paths unless they are intentionally terminal states.

## 6. Event Naming Requirements
**Rule**: All transitions must have a **named event** (non-empty), except:
- `["", "*", <Initial>]` for initial default transitions
- Optional default catch-alls using `*` where appropriate

**Validation**: Events must follow camelCase naming convention and be semantically meaningful.

## 7. Hierarchy Consistency
**Rule**: A transition may only connect states that are **direct sub-states of the state declaring it**. A transition never reaches into a descendant's internals or across to another branch: model those as exit events handled by the parent.

**Validation**: Cross-level jumps should be modeled through exit events handled by the parent rather than directly referencing deep descendants.

This constrains *which states a transition may connect*, not *where those states are defined*. The definition of a referenced key is resolved up the ancestor chain (see [State Definition Resolution](/documentation/concepts/fsm-state-schema/)), so a transition may legitimately reference a state defined several levels above the scope that uses it.

### 7.1 Resolvability
**Rule**: Every state key appearing in a transition must be defined in the declaring state's `states:` or in the `states:` of one of its ancestors.

**Validation**: An unresolved key is **not** reported by the engine. The state is created empty and the process continues, usually presenting as a machine that silently stalls in a state with no behaviour. Validate keys statically.

### 7.2 Deliberate Shadowing
**Rule**: Where the same key is defined at more than one depth, the nearest definition wins.

**Validation**: Prefer distinct keys unless the shadowing is intentional and documented, since a reader must otherwise walk the ancestor chain to know which definition applies.

## 8. Single Source of Truth
**Rule**: Declare **all** relationships between siblings in the parent's `transitions:` block to avoid ambiguity.

**Validation**: Sibling state relationships must have exactly one authoritative declaration point. A scope that instantiates a shared definition is not declaring a sibling relationship — see Rule 2.

## 9. Determinism with Wildcards
**Rule**: If you use `*` (wildcard) transitions, ensure they do not make the machine ambiguous with overlapping specific events at the same priority level.

**Validation**: Wildcard usage must not create transition conflicts or ambiguous behavior.

## 10. Complex Process Validation Rules

### 10.1 Hierarchical State Decomposition
**Rule**: When encountering lengthy processes with many sequential steps, group related steps into logical phases represented as composite states with sub-states.

**Validation**: 
- Composite states should represent meaningful logical phases
- Sub-states within a phase should be semantically related
- Each hierarchical level should maintain manageable complexity (typically 3-7 states per level)

**Example**:
```yaml
key: OrderFulfillment
description: Complete order processing workflow
transitions:
  - ["", "*", OrderValidation]
  - [OrderValidation, validated, PaymentProcessing]
  - [PaymentProcessing, paymentCompleted, InventoryManagement]
  - [InventoryManagement, allocated, Shipping]
  - [Shipping, shipped, ""]
states:
  - key: OrderValidation
    description: Validate order details and customer information
    events: [validated, validationFailed]
  - key: PaymentProcessing
    description: Process payment and handle billing
    events: [paymentCompleted, paymentFailed]
  - key: InventoryManagement
    description: Allocate inventory for the order
    events: [allocated, outOfStock]
  - key: Shipping
    description: Ship the order to customer
    events: [shipped, shippingFailed]
```

### 10.2 Cycle Break Event Validation
**Rule**: Pay special attention to states with cycles to ensure there are events breaking these cycles (to avoid infinite loops).

**Validation**: Every cyclical pattern must have at least one exit condition that generates an event leading outside the cycle. All cycles must include:

- **Termination Conditions**: Clear criteria for exiting the cycle
- **Progress Events**: Events indicating meaningful progress within iterations
- **Failure Safeguards**: Events that break cycles when error conditions or limits are exceeded

**Required Cycle Validation Checks**:
- Each cycle has at least one exit event leading outside the loop
- Maximum iteration limits are defined (e.g., "maxRetriesExceeded")
- Success conditions break the cycle (e.g., "success", "approved")
- Timeout or failure conditions provide alternative exits
- Progress is measurable within each cycle iteration

**Example - Valid Retry Loop**:
```yaml
key: DocumentReview
transitions:
  - ["", "*", UnderReview]
  - [UnderReview, approved, Approved]          # Success exit
  - [UnderReview, requiresRevision, RequiresRevision]
  - [RequiresRevision, revised, UnderReview]   # Cycle continuation
  - [RequiresRevision, maxRevisionsExceeded, Rejected]  # Failure exit
  - [Approved, published, ""]
  - [Rejected, archived, ""]
states:
  - key: UnderReview
    description: Document being reviewed by approvers
    events: [approved, requiresRevision]
  - key: RequiresRevision
    description: Document needs revisions from author
    events: [revised, maxRevisionsExceeded]
  - key: Approved
    description: Document approved and ready for publishing
    events: [published]
  - key: Rejected
    description: Document rejected after max revisions
    events: [archived]
```

### 10.3 Branching and Decision Point Validation
**Rule**: Identify and properly model conditional branching points and decision logic within processes.

**Validation**: 
- Decision points must have clearly defined conditions for each branch
- All possible outcomes from decision states must be covered by transitions
- Branch conditions should be mutually exclusive and collectively exhaustive
- Decision logic must be deterministic (no ambiguous branching)

**Required Branching Validation Checks**:
- All decision outcomes are represented by distinct events
- Branch conditions are mutually exclusive
- All possible decision paths are covered
- Default/fallback branches are included where appropriate

**Example - Valid Decision Branching**:
```yaml
key: AccountValidation
transitions:
  - ["", "*", ValidateCredentials]
  - [ValidateCredentials, validCredentials, CheckAccountStatus]
  - [ValidateCredentials, invalidCredentials, AuthenticationFailed]
  - [CheckAccountStatus, activeAccount, GrantAccess]
  - [CheckAccountStatus, suspendedAccount, AccountSuspended]
  - [CheckAccountStatus, expiredAccount, AccountExpired]
  - [GrantAccess, accessGranted, ""]
  - [AuthenticationFailed, loginFailed, ""]
  - [AccountSuspended, notifyUser, ""]
  - [AccountExpired, redirectRenewal, ""]
states:
  - key: ValidateCredentials
    description: Check username and password
    events: [validCredentials, invalidCredentials]
  - key: CheckAccountStatus
    description: Verify account is active and valid
    events: [activeAccount, suspendedAccount, expiredAccount]
  - key: GrantAccess
    description: Grant access to the system
    events: [accessGranted]
  - key: AuthenticationFailed
    description: Authentication has failed
    events: [loginFailed]
  - key: AccountSuspended
    description: Account is suspended
    events: [notifyUser]
  - key: AccountExpired
    description: Account has expired
    events: [redirectRenewal]
```

### 10.4 Sub-process Integration Validation
**Rule**: Sub-processes must be properly integrated with their parent processes while maintaining clear boundaries.

**Validation**:
- Sub-processes should have well-defined entry and exit points
- Parent processes must handle all exit events from sub-processes
- Sub-process scope and responsibilities should be clearly bounded
- Data flow between parent and sub-processes must be explicit

## 11. Event-Transition Consistency Rules

### 11.1 Forward Event-Transition Validation
**Rule**: All events defined in a state's `events` field must have corresponding transitions defined either in the current parent's `transitions` section or in ancestor parent states' `transitions` sections.

**Validation**: Every event that a state can emit must have a defined transition path that handles that event.

**CORRECT:**
```yaml
key: OrderProcess
transitions:
  - ["", "*", ValidateOrder]
  - [ValidateOrder, orderValid, ProcessPayment]     # Handles orderValid event
  - [ValidateOrder, orderInvalid, RejectOrder]      # Handles orderInvalid event
  - [ProcessPayment, paymentSuccess, FulfillOrder]
  - [ProcessPayment, paymentFailed, NotifyFailure]
  - [FulfillOrder, orderFulfilled, ""]
  - [RejectOrder, orderRejected, ""]
  - [NotifyFailure, notificationSent, ""]
states:
  - key: ValidateOrder
    description: Validate order details
    events: [orderValid, orderInvalid]              # Both events have transitions
  - key: ProcessPayment
    description: Process customer payment
    events: [paymentSuccess, paymentFailed]         # Both events have transitions
  - key: FulfillOrder
    description: Fulfill the validated order
    events: [orderFulfilled]                        # Event has transition
  - key: RejectOrder
    description: Reject invalid order
    events: [orderRejected]                         # Event has transition
  - key: NotifyFailure
    description: Notify about payment failure
    events: [notificationSent]                      # Event has transition
```

**INCORRECT:**
```yaml
key: OrderProcess
transitions:
  - ["", "*", ValidateOrder]
  - [ValidateOrder, orderValid, ProcessPayment]
  # Missing transition for orderInvalid event
states:
  - key: ValidateOrder
    description: Validate order details
    events: [orderValid, orderInvalid]              # AVOID: orderInvalid has no transition
```

**Shared definitions.** A shared state definition's `events:` is the **union** across all its callers, and no single scope handles all of them. Satisfy this rule **per referencing scope** instead: each event in the definition's `events:` must be handled by at least one scope that references it, and every scope that references it must handle at least one. Requiring every scope to handle every event would make sharing impossible (see [State Definition Resolution](/documentation/concepts/fsm-state-schema/)).

### 11.2 Reverse Transition-Event Validation
**Rule**: All events referenced in transitions must exist in the `events` field of the corresponding source state or be inherited from parent states.

**Validation**: Every transition event must be declared as an emittable event by the source state.

**CORRECT:**
```yaml
key: UserAuth
transitions:
  - ["", "*", Login]
  - [Login, loginSuccess, Dashboard]               # loginSuccess declared in Login state
  - [Login, loginFailed, RetryLogin]               # loginFailed declared in Login state
  - [RetryLogin, retry, Login]                     # retry declared in RetryLogin state
  - [RetryLogin, giveUp, LoginCancelled]           # giveUp declared in RetryLogin state
states:
  - key: Login
    description: User login attempt
    events: [loginSuccess, loginFailed]             # Events match transitions
  - key: RetryLogin
    description: Allow user to retry login
    events: [retry, giveUp]                         # Events match transitions
  - key: Dashboard
    description: User dashboard
    events: []
  - key: LoginCancelled
    description: Login process cancelled
    events: []
```

**INCORRECT:**
```yaml
key: UserAuth
transitions:
  - ["", "*", Login]
  - [Login, loginSuccess, Dashboard]
  - [Login, unauthorizedAccess, SecurityAlert]     # AVOID: unauthorizedAccess not in Login events
states:
  - key: Login
    description: User login attempt
    events: [loginSuccess, loginFailed]             # Missing unauthorizedAccess event
```

### 11.3 Hierarchical Event Inheritance
**Rule**: Child states can emit events that are handled by parent state transitions, but such events must be explicitly documented in the child state's `events` field.

**Validation**: Event handling can bubble up the hierarchy, but event emission must be explicitly declared at each level.

**CORRECT:**
```yaml
key: DocumentWorkflow
transitions:
  - ["", "*", Editing]
  - [Editing, documentCompleted, Review]           # Parent handles child's exit event
  - [Review, approved, Published]
  - [Review, rejected, Editing]
states:
  - key: Editing
    description: Document editing phase
    transitions:
      - ["", "*", Draft]
      - [Draft, save, Draft]
      - [Draft, submit, Validation]
      - [Validation, valid, ""]                    # Exit to parent with documentCompleted
      - [Validation, invalid, Draft]
    states:
      - key: Draft
        description: Drafting the document
        events: [save, submit]
      - key: Validation
        description: Validate document before submission
        events: [valid, invalid, documentCompleted] # documentCompleted for parent
  - key: Review
    description: Document review phase
    events: [approved, rejected]
  - key: Published
    description: Document is published
    events: []
```

### 11.4 Exit Event Propagation
**Rule**: When a child state uses `["<state>", "<event>", ""]` to exit to its parent, the parent must handle that event in its own transitions.

**Validation**: Exit events from child states must be caught and processed by parent states.

**CORRECT:**
```yaml
key: TaskExecution
transitions:
  - ["", "*", Execute]
  - [Execute, taskCompleted, Cleanup]              # Parent handles exit event
  - [Execute, taskFailed, ErrorHandling]           # Parent handles exit event
  - [Cleanup, cleanupDone, ""]
  - [ErrorHandling, errorResolved, ""]
states:
  - key: Execute
    description: Execute the task
    transitions:
      - ["", "*", Prepare]
      - [Prepare, ready, Run]
      - [Run, success, ""]                         # Exit with taskCompleted
      - [Run, failure, ""]                         # Exit with taskFailed
    states:
      - key: Prepare
        description: Prepare for execution
        events: [ready]
      - key: Run
        description: Run the task
        events: [success, failure, taskCompleted, taskFailed] # Include exit events
```

## Event-Transition Consistency Validation Checklist

Add these checks to your validation process:

### Forward Validation (Events → Transitions)
- Every event in a state's `events` field has a corresponding transition in the parent's `transitions` section
- Events handled by no scope referencing the state are flagged as unreachable/dead events
- Inherited events from parent states are properly resolved in ancestor transitions

### Reverse Validation (Transitions → Events)  
- Every event referenced in a transition exists in the source state's `events` field
- Events used in transitions but not declared in states are flagged as undeclared events
- Special events like initial transitions (`""`) and wildcards (`"*"`) are handled appropriately

### Hierarchical Event Flow
- Child state exit events (`["<state>", "<event>", ""]`) are handled by parent state transitions
- Events that bubble up the hierarchy are properly declared at each level
- Parent states handle all possible exit events from their child states

### Event Scope Validation
- Events are scoped appropriately (state-level vs parent-level handling)
- No events are declared but never used in any transitions
- No transitions reference events that don't exist in the state hierarchy

## Semantic Validation
- **State Existence**: All states mentioned in transitions exist within the corresponding parent state definitions
- **Reachability**: Every defined state is reachable via transitions
- **Exit Transition Presence**: Each state includes at least one exit transition (unless final)
- **Named Events**: Every transition is associated with a named event (except for initial/exit defaults)
- **Event Coverage**: Every event listed in a state's `events` field has a matching transition in the parent's transition section
- **Transition Event Validity**: Every event referenced in transitions exists in the source state's `events` field or parent state hierarchy
- **Semantic Compatibility**: Transitions to the same target state only happen when the originating step outcomes are semantically compatible

## Formal Validation Checklist

Before finalizing any HFSM definition, verify the following:

### Structural Validation
- Every composite state has `["", "*", <InitialSubState>]`
- All sibling transitions are in the immediate parent
- Every state referenced in transitions resolves — in the parent's `states:` or an ancestor's
- Each non-final state has at least one outgoing transition
- All states are reachable from the top-level initial transition
- Exit events from sub-states are captured at the parent level and routed to valid targets
- Events are non-empty and consistently named; wildcard use is intentional and non-ambiguous

### Complex Process Validation
- **Hierarchical Decomposition**: Long processes are broken into logical phases
- **Cycle Break Events**: All cycles have termination conditions, progress events, and failure safeguards
- **Decision Point Coverage**: All branching conditions are mutually exclusive and exhaustive
- **Sub-process Integration**: Clear boundaries and event handling between parent and sub-processes
- **Maximum Complexity**: Each hierarchical level maintains manageable complexity (3-7 states)

### Field Validation
- Each state has a clear `description` and `outcome` (recommended)
- `actors` and `object` fields are properly defined where applicable
- `events` field is present for all leaf states — those driving no `states:` and no `transitions:` (mandatory)

### Semantic Validation
- **State Existence**: All states mentioned in transitions exist within the corresponding parent state definitions
- **Reachability**: Every defined state is reachable via transitions
- **Exit Transition Presence**: Each state includes at least one exit transition (unless final)
- **Named Events**: Every transition is associated with a named event (except for initial/exit defaults)
- **Event Coverage**: Every event listed in a state's `events` field has a matching transition in the parent's transition section
- **Semantic Compatibility**: Transitions to the same target state only happen when the originating step outcomes are semantically compatible

### Event-State Compatibility Rule
**Rule**: Ensure that transitions to the same target state only happen when the originating step outcomes are semantically compatible.

**WRONG:**
```yaml
transitions:
  - [ValidateAccount, accountValid, HandleRequest]
  - [ValidateAccount, accountInvalid, HandleRequest]  # Incompatible outcomes
```

**CORRECT:**
```yaml
transitions:
  - [ValidateAccount, accountValid, HandleRequest]
  - [ValidateAccount, accountNotFound, CreateAccount]
  - [CreateAccount, accountCreated, HandleRequest]  # Compatible outcomes
```

## Validation Implementation

When implementing HFSM validation, incorporate these programmatic checks:

1. **Structural Integrity**: Verify parent-child relationships and transition declarations
2. **Event Flow Validation**: Ensure events emitted by states correspond to valid transitions
3. **Reachability Analysis**: Perform graph traversal to verify all states are accessible
4. **Semantic Consistency**: Validate that event semantics align with state outcomes
5. **Naming Convention Compliance**: Check camelCase for events, PascalCase for states
6. **Cycle Detection and Validation**: Identify cycles and verify proper exit conditions
7. **Hierarchical Complexity Analysis**: Ensure appropriate decomposition of complex processes
8. **Decision Logic Validation**: Verify complete and non-ambiguous branching conditions

[`@statewalker/fsm-validator`](/packages/fsm-validator/) implements these checks as 25
lexical, structural and semantic rules; [Validate a configuration](/validate/) runs it in the
page.
