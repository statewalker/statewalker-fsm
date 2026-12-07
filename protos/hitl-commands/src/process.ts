// The expense process, declared as data: transitions, display blocks and request forms (JSON
// Schema). No view code here. `{{name}}` in markdown is filled from the collected values.
import type { FsmStateConfig } from "@statewalker/fsm";
import type { ObjectSchema, RequestKind, RequiredUnless } from "./requests.ts";

export interface AskSpec {
  kind: Exclude<RequestKind, "display">;
  title: string;
  schema: ObjectSchema;
  constraints?: RequiredUnless[];
  addressedTo?: { kind: string }[];
  /** Put the collected values into the form as defaults. */
  prefill?: boolean;
  /** What an answer does: keep its content as the process values, then dispatch an event. */
  onAnswer: { store?: boolean; event?: string; eventFrom?: string };
}

export interface StateSpec {
  display?: { title: string; markdown: string };
  ask?: AskSpec;
}

export interface ProcessDefinition {
  key: string;
  transitions: FsmStateConfig["transitions"];
  states: Record<string, StateSpec>;
}

export const expense: ProcessDefinition = {
  key: "expense",
  transitions: [
    ["", "*", "Collect"],
    ["Collect", "answered", "Review"],
    ["Review", "approve", "Done"],
    ["Review", "revise", "Collect"],
    ["Review", "reject", "Rejected"],
  ],
  states: {
    Collect: {
      display: {
        title: "New expense",
        markdown: "Describe the expense and attach the **receipt** (a `run:` file reference).",
      },
      ask: {
        kind: "questions",
        title: "Expense details",
        prefill: true,
        schema: {
          type: "object",
          properties: {
            title: { type: "string", title: "Title", minLength: 1 },
            amount: { type: "number", title: "Amount", minimum: 0 },
            receipt: { type: "string", title: "Receipt", format: "uri" },
          },
          required: ["title", "amount", "receipt"],
        },
        onAnswer: { store: true, event: "answered" },
      },
    },
    Review: {
      display: {
        title: "Expense to review",
        markdown: "- Title: {{title}}\n- Amount: {{amount}}\n- Receipt: {{receipt}}",
      },
      ask: {
        kind: "approval",
        title: "Approve this expense?",
        addressedTo: [{ kind: "person" }],
        schema: {
          type: "object",
          properties: {
            decision: { type: "string", title: "Decision", enum: ["approve", "revise", "reject"] },
            comment: { type: "string", title: "Comment" },
          },
          required: ["decision"],
        },
        constraints: [
          {
            requiredUnless: { field: "comment", unless: { field: "decision", equals: "approve" } },
          },
        ],
        onAnswer: { eventFrom: "decision" },
      },
    },
    Done: { display: { title: "Done", markdown: "The expense **{{title}}** is approved." } },
    Rejected: {
      display: { title: "Rejected", markdown: "The expense **{{title}}** was rejected." },
    },
  },
};

export const toConfig = (def: ProcessDefinition): FsmStateConfig => ({
  key: def.key,
  transitions: def.transitions,
  states: Object.keys(def.states).map((key) => ({ key })),
});
