// The scenario's process: what a process author writes. Every form is declared as data.
import type { FsmStateConfig } from "@statewalker/fsm";
import type { ProcessDefinition, Stage } from "./engine.ts";
import type { AnswerSchema } from "./schema.ts";

export const questionsSchema: AnswerSchema = {
  type: "object",
  properties: {
    title: { type: "string", title: "Title", minLength: 1 },
    amount: { type: "number", title: "Amount", minimum: 0 },
    receipt: {
      type: "string",
      title: "Receipt",
      format: "uri",
      description: "A run: reference to the receipt file",
    },
  },
  required: ["title", "amount", "receipt"],
  additionalProperties: false,
};

// "comment required unless approve" is not expressible in the accepted subset (no if/then):
// the state checks it when the answer arrives.
export const approvalSchema: AnswerSchema = {
  type: "object",
  properties: {
    decision: { type: "string", title: "Decision", enum: ["approve", "revise", "reject"] },
    comment: { type: "string", title: "Comment" },
  },
  required: ["decision"],
  additionalProperties: false,
};

export const expenseConfig: FsmStateConfig = {
  key: "expense",
  transitions: [
    ["", "*", "Collect"],
    ["Collect", "answered", "Review"],
    ["Collect", "cancel", "Rejected"],
    ["Review", "approve", "Done"],
    ["Review", "revise", "Collect"],
    ["Review", "reject", "Rejected"],
  ],
  states: [{ key: "Collect" }, { key: "Review" }, { key: "Done" }, { key: "Rejected" }],
};

interface Expense {
  title: string;
  amount: number;
  receipt: string;
}

const summary = (e: Expense) =>
  `| Title | Amount | Receipt |\n|---|---|---|\n| ${e.title} | ${e.amount} | ${e.receipt} |`;

const stages: Record<string, Stage> = {
  Collect: {
    ui: (data) => [
      {
        kind: "display",
        name: "intro",
        format: "markdown",
        text: "## New expense\nDescribe the expense and attach the receipt.",
      },
      {
        kind: "input",
        name: "questions",
        requestKind: "questions",
        message: "Describe the expense",
        schema: questionsSchema,
        ...(data.expense ? { default: data.expense as Record<string, unknown> } : {}),
      },
    ],
    answered: (_name, value, data) => {
      data.expense = value;
      return { event: "answered" };
    },
    declined: (_name, reason, data) => {
      data.outcome = `Declined: ${reason}`;
      return { event: "cancel" };
    },
  },
  Review: {
    ui: (data) => [
      {
        kind: "display",
        name: "summary",
        format: "markdown",
        text: summary(data.expense as Expense),
      },
      {
        kind: "input",
        name: "approval",
        requestKind: "approval",
        message: "Approve this expense?",
        schema: approvalSchema,
        audience: { kind: "person" },
      },
    ],
    answered: (_name, value, data) => {
      const { decision, comment } = value as { decision: string; comment?: string };
      if (decision !== "approve" && !comment)
        return { refuse: "comment is required unless approve" };
      if (decision === "reject") data.outcome = `Rejected: ${comment}`;
      return { event: decision };
    },
    declined: () => ({ refuse: "an approval cannot be declined; answer reject instead" }),
  },
  Done: {
    ui: (data) => [
      {
        kind: "display",
        name: "result",
        format: "markdown",
        text: `## Approved\n${summary(data.expense as Expense)}`,
      },
    ],
  },
  Rejected: {
    ui: (data) => [
      { kind: "display", name: "result", format: "markdown", text: `## ${data.outcome}` },
    ],
  },
};

export const expenseProcess: ProcessDefinition = { config: expenseConfig, stages };
