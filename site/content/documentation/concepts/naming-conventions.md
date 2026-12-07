---
title: Naming conventions
description: "Common patterns for naming states, events and processes, with examples and anti-patterns."
---


:::note[See also]
- [FSM Main Concepts](/documentation/concepts/) -- description of main concepts for Hierarchical Finite State Machines
- [TypeScript / JSON Schema](/documentation/concepts/fsm-state-schema/) -- formal process definitions
- [FSM States Validation Rules](/documentation/concepts/fsm-state-validation/) -- detailed rules and guidelines for validating Hierarchical Finite State Machine configurations
:::

Thoughtful naming strategies form the cornerstone of maintainable finite state machines, transforming technical specifications into self-documenting workflows that communicate intent clearly to both developers and stakeholders. As state machine complexity grows, consistent nomenclature becomes essential for team collaboration, reducing the mental overhead required to understand system behavior and preventing miscommunication during development and maintenance phases.

Rather than imposing rigid rules, these conventions provide adaptable frameworks that respect domain-specific terminology while maintaining readability across different business contexts. When applied systematically, well-chosen names enable state machines to function as living documentation that accurately reflects business processes, making them valuable tools for implementation, communication, and long-term system evolution.

## State Naming Guidelines

### Use Action-Oriented Names

States often represent an action or a condition of an entity. Use descriptive, action-oriented names to make their purpose clear.

```typescript
// GOOD: Clear action-oriented names
"SendMessage", "HandleError", "ValidateInput"
"ProcessingOrder", "LoadingData", "ConnectingToServer"

// AVOID: Generic or vague names
"State1", "CurrentState", "Process"
```

### Choose Consistent Verb Patterns

Stick to a single tense pattern across all state names, typically present participle (-ing verbs) to indicate ongoing activities.

```typescript
// GOOD: Consistent present participle pattern
"Loading", "Processing", "Waiting", "Authenticating", "Validating"

// GOOD: Alternative adjective pattern for conditions
"Ready", "Complete", "Failed", "Idle", "Busy"

// AVOID: Mixing tenses
"SendEmail", "ProcessingData", "Loaded" // Mixed patterns
```

### Use PascalCase Consistently

Use PascalCase for all state names to maintain consistency.

```typescript
// GOOD: Correct PascalCase
"SendMessage", "HandleError", "ProcessingOrder"

// AVOID: Other cases
"send_message", "HANDLE_ERROR", "processing-order"
```

### Keep Names Concise but Descriptive

Balance clarity with brevity, avoiding overly long or ambiguous names.

```typescript
// GOOD: Good balance
"ProcessingOrder", "ValidatingInput", "WaitingForResponse"

// AVOID: Too verbose
"CurrentlyProcessingTheCustomerOrderInTheBackground"

// AVOID: Too vague
"Process", "Handle", "Check"
```

### Avoid Redundant Context

Do not include information already implied by the FSM structure or context.

```typescript
// GOOD: Clean names (when under OrderProcessing parent)
"Validating", "PaymentProcessing", "Shipping"

// AVOID: Redundant prefixes
"OrderProcessing_Validating", "OrderProcessing_PaymentProcessing"
```

### Use Domain-Specific Language

Match names with terminology used in your business domain.

```typescript
// GOOD: E-commerce domain
"BrowsingCatalog", "AddingToCart", "ProcessingCheckout", "ConfirmingOrder"

// GOOD: Medical domain
"SchedulingAppointment", "ReviewingSymptoms", "PrescribingMedication"

// GOOD: Financial domain
"ValidatingAccount", "ProcessingTransfer", "ReconcilingBalance"
```

## Event Naming Guidelines

### Use Command Pattern for User Actions

Use imperative verbs for user-initiated events.

```typescript
// GOOD: User commands (camelCase)
"login", "logout", "submit", "cancel", "retry", "save", "delete"
```

### Use Past Tense for System Events

Use past tense for system-generated events or completed actions.

```typescript
// GOOD: System notifications (camelCase)
"dataLoaded", "validationFailed", "timeoutOccurred", "paymentProcessed"
```

### Group Related Events

Use prefixes to organize related events when needed.

```typescript
// GOOD: Organized event groups
"api.requestSent", "api.responseReceived", "api.errorOccurred"
"ui.buttonClicked", "ui.formSubmitted", "ui.modalOpened"
```

## Process Naming Guidelines

### Name After Business Workflows

Choose process names that reflect the business workflow they represent.

```typescript
// GOOD: Business process names
"UserRegistration", "OrderFulfillment", "PaymentProcessing"
"ContentModeration", "InventoryManagement", "CustomerSupport"
```

### Use Clear Technical Names

For technical processes, use descriptive names that indicate their purpose.

```typescript
// GOOD: Technical process names
"DataSynchronization", "CacheManagement", "ErrorRecovery"
"SessionManagement", "BackupOperation", "DeploymentPipeline"
```

## Practical Examples

### Order Management System

```typescript
// Top-level states
"CreatingOrder", "ProcessingOrder", "CompletingOrder", "CancellingOrder"

// Nested states under ProcessingOrder
"ValidatingOrder", "ProcessingPayment", "PreparingShipment"

// Events
"submitOrder", "paymentConfirmed", "validationFailed", "orderCancelled"
```

### User Authentication System

```typescript
// States
"Anonymous", "Authenticating", "Authenticated", "AccountLocked"

// Events  
"login", "loginSuccess", "loginFailure", "logout", "lockAccount"
```

### Content Management Workflow

```typescript
// States
"Draft", "UnderReview", "RevisionRequested", "Approved", "Published"

// Events
"submitForReview", "requestRevision", "approve", "publish", "archive"
```

## Anti-Patterns to Avoid

### Generic Names
```typescript
// AVOID
"State1", "State2", "NextState", "PreviousState"

// PREFER: Use specific names
"WaitingForInput", "ProcessingData", "DisplayingResults"
```

### Implementation Details
```typescript
// AVOID: Exposing implementation
"ComponentMounted", "UseStateUpdated", "EffectRunning"

// PREFER: Focus on business meaning
"Ready", "Updating", "Synchronizing"
```

### Negative Conditions
```typescript
// AVOID: Negative conditions
"NotLoading", "NotReady", "NotAuthenticated"

// PREFER: Use positive alternatives
"Idle", "Waiting", "Anonymous"
```

## Consistency Checklist

Before finalizing names, verify:

- **Clarity**: Can someone unfamiliar with the code understand the purpose?
- **Consistency**: Do similar concepts use similar naming patterns?
- **Domain Alignment**: Do names match business terminology?
- **Simplicity**: Are names as simple as possible while remaining clear?
- **Future-Proof**: Will names remain meaningful as the system evolves?
