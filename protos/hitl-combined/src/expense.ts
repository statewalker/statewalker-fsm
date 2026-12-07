// PROTOTYPE - throwaway. The shared scenario: an expense is collected, reviewed, then done or
// rejected. Every request is declared as data; the triggers turn answers into events.

import type { ProcessDef } from "./engine.ts";
import type { AnswerSchema } from "./state-data.ts";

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
        ctx.declare("form", {
          blocks: [
            {
              kind: "markdown",
              text: "## New expense\nDescribe the expense and attach the receipt.",
            },
          ],
          request: {
            id: "questions",
            kind: "questions",
            message: previous ? "Revise the expense" : "Describe the expense",
            schema: questionsSchema,
            default: previous,
          },
          intents: [
            {
              name: "cancel",
              label: "Cancel the expense",
              input: {
                type: "object",
                properties: { reason: { type: "string", title: "Reason" } },
              },
            },
          ],
        });
      },
      trigger(ctx) {
        const form = ctx.get("form");
        if (form?.intents.some((i) => i.name === "cancel" && i.calls.length > 0)) return "cancel";
        if (form?.request?.status !== "answered") return undefined;
        ctx.vars.expense = form.request.answer;
        return "answered";
      },
    },
    Review: {
      enter(ctx) {
        const e = ctx.vars.expense as Expense;
        ctx.declare("review", {
          blocks: [{ kind: "markdown", text: `## Review\n${summary(e)}` }],
          request: {
            id: "approval",
            kind: "approval",
            message: "Approve this expense?",
            schema: approvalSchema,
            addressee: { kind: "person" },
          },
        });
      },
      check(_key, answer) {
        return answer.decision !== "approve" && !answer.comment
          ? "comment is required unless approve"
          : undefined;
      },
      trigger(ctx) {
        const r = ctx.get("review")?.request;
        return r?.status === "answered" ? (r.answer?.decision as string) : undefined;
      },
    },
    Done: {
      enter(ctx) {
        ctx.declare("result", {
          blocks: [
            { kind: "markdown", text: `## Approved\n${summary(ctx.vars.expense as Expense)}` },
          ],
        });
      },
    },
    Rejected: {
      enter(ctx) {
        ctx.declare("result", { blocks: [{ kind: "markdown", text: "## Rejected" }] });
      },
    },
  },
};
