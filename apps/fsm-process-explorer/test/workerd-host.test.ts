// The apps' workerd hosts (run objects, the default, and the engine object) let only their own
// pages connect (statewalker/statewalker-root#768): a page of another site, and one reaching a
// host under another host name (DNS rebinding), are refused.
import { describe, expect, it } from "vitest";
import { mayConnect } from "../workerd/connect.ts";

const upgrade = (url: string, origin?: string) =>
  new Request(url, { headers: { upgrade: "websocket", ...(origin ? { origin } : {}) } });

describe("the workerd hosts", () => {
  it("lets its own pages and programs without an Origin connect, on a local name", () => {
    expect(mayConnect(upgrade("http://localhost:8787/connect", "http://localhost:8787"))).toBe(
      true,
    );
    expect(mayConnect(upgrade("http://127.0.0.1:8787/connect", "http://127.0.0.1:8787"))).toBe(
      true,
    );
    expect(mayConnect(upgrade("http://localhost:8787/connect"))).toBe(true);
  });

  it("refuses another site's page, and a page reaching it under another name", () => {
    expect(mayConnect(upgrade("http://localhost:8787/connect", "http://evil.example"))).toBe(false);
    expect(mayConnect(upgrade("http://localhost:8787/connect", "http://localhost:9999"))).toBe(
      false,
    );
    expect(mayConnect(upgrade("http://localhost:8787/connect", "null"))).toBe(false);
    // DNS rebinding: the page's own origin, under the attacker's name
    const rebound = "http://attacker.example:8787";
    expect(mayConnect(upgrade(`${rebound}/connect`, rebound))).toBe(false);
    expect(mayConnect(upgrade(`${rebound}/connect`))).toBe(false);
  });

  it("answers to the names it is given, for a deployment", () => {
    const hosts = ["fsm.example.com"];
    const site = "https://fsm.example.com";
    expect(mayConnect(upgrade(`${site}/connect`, site), hosts)).toBe(true);
    expect(mayConnect(upgrade(`${site}/connect`, "https://evil.example"), hosts)).toBe(false);
  });
});
