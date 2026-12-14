// The apps' workerd host refuses a WebSocket from another site's page (statewalker/statewalker-root#768).
import { describe, expect, it } from "vitest";
import { sameOrigin } from "../workerd/host.ts";

const upgrade = (origin?: string) =>
  new Request("http://localhost:8787/connect", {
    headers: { upgrade: "websocket", ...(origin ? { origin } : {}) },
  });

describe("the workerd host", () => {
  it("lets its own pages and programs without an Origin connect, not another site's page", () => {
    expect(sameOrigin(upgrade("http://localhost:8787"))).toBe(true);
    expect(sameOrigin(upgrade())).toBe(true);
    expect(sameOrigin(upgrade("http://evil.example"))).toBe(false);
    expect(sameOrigin(upgrade("http://localhost:9999"))).toBe(false);
  });
});
