// The example machines of packages/fsm/examples, as the pages run them in the browser. The
// examples themselves are Node scripts (they read process.argv to run as a program), so a page
// shows their source with a `src=` fence and runs these configurations, kept identical to the
// examples' by lib/machines.test.ts.
import type { FsmStateConfig } from "@statewalker/fsm";

export const trafficLight: FsmStateConfig = {
  key: "TrafficLight",
  transitions: [
    ["", "*", "Operating"],
    ["Operating", "fault", "Blinking"],
    ["Blinking", "repair", "Operating"],
  ],
  states: [
    {
      key: "Operating",
      transitions: [
        ["", "*", "Red"],
        ["Red", "tick", "Green"],
        ["Green", "tick", "Yellow"],
        ["Yellow", "tick", "Red"],
      ],
    },
  ],
};

export const wizard: FsmStateConfig = {
  key: "Wizard",
  transitions: [
    ["", "*", "Form"],
    ["Form", "saved", "Done"],
    ["*", "cancel", "Cancelled"],
  ],
  states: [
    {
      key: "Form",
      transitions: [
        ["", "*", "Name"],
        ["Name", "next", "Email"],
        ["Email", "back", "Name"],
        ["Email", "next", "Confirm"],
        ["Confirm", "back", "Email"],
        ["Confirm", "submit", "Saving"],
        ["Saving", "saved", ""],
      ],
    },
  ],
};

export const csvLine: FsmStateConfig = {
  key: "CsvLine",
  transitions: [
    ["", "*", "FieldStart"],
    ["FieldStart", "comma", "FieldStart"],
    ["FieldStart", "quote", "Quoted"],
    ["FieldStart", "char", "Unquoted"],
    ["FieldStart", "end", ""],
    ["Unquoted", "char", "Unquoted"],
    ["Unquoted", "comma", "FieldStart"],
    ["Unquoted", "end", ""],
    ["Quoted", "char", "Quoted"],
    ["Quoted", "comma", "Quoted"],
    ["Quoted", "quote", "QuoteInQuoted"],
    ["QuoteInQuoted", "quote", "Quoted"], // "" → a literal quote
    ["QuoteInQuoted", "comma", "FieldStart"],
    ["QuoteInQuoted", "end", ""],
  ],
};

export const client: FsmStateConfig = {
  key: "Client",
  transitions: [
    ["", "*", "Connecting"],
    ["Connecting", "connected", "Connected"],
    ["Connecting", "failed", "Backoff"],
    ["Backoff", "retry", "Connecting"],
    ["Backoff", "giveUp", ""],
    ["Connected", "dropped", "Connecting"],
    ["*", "close", ""],
  ],
};

export const checkout: FsmStateConfig = {
  key: "Checkout",
  transitions: [
    ["", "*", "Cart"],
    ["Cart", "checkout", "Payment"],
    ["Payment", "paid", "Receipt"],
  ],
  states: [
    {
      key: "Cart",
      transitions: [
        ["", "*", "Browsing"],
        ["Browsing", "add", "Browsing"],
      ],
    },
  ],
};

export const orderWorkflow: FsmStateConfig = {
  key: "Order",
  transitions: [
    ["", "*", "Validate"],
    ["Validate", "ok", "Charge"],
    ["Validate", "invalid", "Rejected"],
    ["Charge", "ok", "Ship"],
    ["Ship", "ok", "Done"],
    ["*", "failed", "Rejected"],
  ],
};

export const turnstile: FsmStateConfig = {
  key: "Turnstile",
  transitions: [
    ["", "*", "InService"],
    ["InService", "service", "Maintenance"],
    ["Maintenance", "done", "InService"],
  ],
  states: [
    {
      key: "InService",
      transitions: [
        ["", "*", "Locked"],
        ["Locked", "coin", "Unlocked"],
        ["Unlocked", "push", "Locked"],
        ["Unlocked", "coin", "Unlocked"], // extra coins are kept
      ],
    },
  ],
};

/** The media player the @statewalker/fsm README describes: a composite state and bubbling. */
export const player: FsmStateConfig = {
  key: "Player",
  transitions: [
    ["", "*", "Idle"],
    ["Idle", "play", "Active"],
    ["*", "stop", "Idle"],
  ],
  states: [
    {
      key: "Active",
      transitions: [
        ["", "*", "Playing"],
        ["Playing", "pause", "Paused"],
        ["Paused", "play", "Playing"],
      ],
    },
  ],
};
