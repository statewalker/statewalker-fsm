import type { ProcessDefinition } from "./definition.ts";
import type { AnswerSchema } from "./protocol.ts";

const expenseSchema: AnswerSchema = {
  type: "object",
  properties: {
    title: { type: "string", title: "Title" },
    amount: { type: "number", title: "Amount", minimum: 0 },
    receipt: {
      type: "string",
      title: "Receipt",
      format: "uri",
      description: "A run: reference to the receipt file",
    },
  },
  required: ["title", "amount", "receipt"],
};

const approvalSchema: AnswerSchema = {
  type: "object",
  properties: {
    decision: { type: "string", title: "Decision", enum: ["approve", "revise", "reject"] },
    comment: { type: "string", title: "Comment" },
  },
  required: ["decision"],
};

/** The shared scenario, declared as data. */
export const expenseProcess: ProcessDefinition = {
  config: {
    key: "expense",
    transitions: [
      ["", "*", "Collect"],
      ["Collect", "submit", "Review"],
      ["Collect", "cancel", "Rejected"],
      ["Review", "approve", "Done"],
      ["Review", "revise", "Collect"],
      ["Review", "reject", "Rejected"],
      ["Review", "cancel", "Rejected"],
    ],
    states: [{ key: "Collect" }, { key: "Review" }, { key: "Done" }, { key: "Rejected" }],
  },
  states: {
    Collect: {
      data: [
        {
          type: "display",
          name: "intro",
          text: "## New expense\nDescribe the expense and attach the receipt.",
        },
        {
          type: "request",
          name: "expense",
          kind: "questions",
          message: "What did you spend?",
          schema: expenseSchema,
          defaultFrom: "expense",
          display: { title: "Expense", submitLabel: "Submit" },
        },
      ],
      triggers: [
        { request: "questions", when: { status: "answered" }, event: "submit", assign: "expense" },
        { request: "questions", when: { status: "declined" }, event: "cancel" },
      ],
    },
    Review: {
      data: [
        {
          type: "display",
          name: "summary",
          text: "## Review\n**{{expense.title}}**: {{expense.amount}}\n\nReceipt: {{expense.receipt}}",
        },
        {
          type: "request",
          name: "approval",
          kind: "approval",
          message: "Approve this expense?",
          schema: approvalSchema,
          rules: [{ require: "comment", unless: { decision: "approve" } }],
          display: { title: "Approval", submitLabel: "Decide" },
          addressee: { kind: "person" },
        },
      ],
      triggers: [
        {
          request: "approval",
          when: { status: "answered", "answer.decision": "approve" },
          event: "approve",
          assign: "approval",
        },
        {
          request: "approval",
          when: { status: "answered", "answer.decision": "revise" },
          event: "revise",
          assign: "approval",
        },
        {
          request: "approval",
          when: { status: "answered", "answer.decision": "reject" },
          event: "reject",
          assign: "approval",
        },
      ],
    },
    Done: {
      data: [
        { type: "display", name: "done", text: "## Approved\n{{expense.title}} will be paid." },
      ],
    },
    Rejected: {
      data: [{ type: "display", name: "rejected", text: "## Rejected\n{{approval.comment}}" }],
    },
  },
};
