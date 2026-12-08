// PROTOTYPE - throwaway. The shared scenario: an expense is collected, reviewed, then done or
// rejected. Requests, their rules and actions are declared as data; handlers return events.

import type { ProcessDef } from "./engine.ts";
import type { AnswerSchema, Rule } from "./schema.ts";

export const questionsSchema: AnswerSchema = {
  type: "object",
  properties: {
    title: { type: "string", title: "Title", minLength: 1 },
    amount: { type: "number", title: "Amount", minimum: 0 },
    receipt: {
      type: "string",
      title: "Receipt",
      format: "uri",
      description: "a run: file reference",
    },
  },
  required: ["title", "amount", "receipt"],
};

export const approvalSchema: AnswerSchema = {
  type: "object",
  properties: {
    decision: { type: "string", title: "Decision", enum: ["approve", "revise", "reject"] },
    comment: { type: "string", title: "Comment", description: "required unless approve" },
  },
  required: ["decision"],
};

export const approvalRules: Rule[] = [
  {
    require: "comment",
    unless: { field: "decision", in: ["approve"] },
    message: "comment is required unless approve",
  },
];

type Expense = { title: string; amount: number; receipt: string };

const summary = (e: Expense) => `**${e.title}**: ${e.amount} (receipt: ${e.receipt})`;

export const expense: ProcessDef = {
  config: {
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
  },
  states: {
    Collect: {
      enter(ctx) {
        const previous = ctx.vars.expense as Expense | undefined;
        ctx
          .ask("form", {
            kind: "questions",
            message: previous ? "Revise the expense" : "Describe the expense",
            schema: questionsSchema,
            default: previous,
            blocks: [
              {
                kind: "markdown",
                text: "## New expense\nDescribe the expense and attach the receipt.",
              },
            ],
          })
          .onAnswer((answer) => {
            ctx.vars.expense = answer;
            return "answered";
          });
        ctx.action("cancel", { label: "Cancel the expense" }, () => "cancel");
      },
    },
    Review: {
      enter(ctx) {
        const e = ctx.vars.expense as Expense;
        ctx
          .ask("review", {
            kind: "approval",
            message: "Approve this expense?",
            schema: approvalSchema,
            rules: approvalRules,
            addressee: { kind: "person" },
            blocks: [{ kind: "markdown", text: `## Review\n${summary(e)}` }],
          })
          .onAnswer((answer) => answer.decision as string);
      },
    },
    Done: {
      enter(ctx) {
        ctx.show("result", [
          { kind: "markdown", text: `## Approved\n${summary(ctx.vars.expense as Expense)}` },
        ]);
      },
    },
    Rejected: {
      enter(ctx) {
        ctx.show("result", [{ kind: "markdown", text: "## Rejected" }]);
      },
    },
  },
};
