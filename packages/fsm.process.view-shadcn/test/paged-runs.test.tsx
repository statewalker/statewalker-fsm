// The runs list a page at a time (statewalker/statewalker-fsm#231): the newest runs, how many of
// all, and More for the next page.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Explorer } from "../src/index.ts";
import { me, setup } from "./support.ts";

let env: Awaited<ReturnType<typeof setup>> | undefined;
afterEach(async () => {
  cleanup();
  await env?.close();
  env = undefined;
});
const opts = { timeout: 10000 };

describe("the runs list", () => {
  it("shows the newest page and how many runs there are; More adds the next page", async () => {
    env = await setup([], { runsPage: 2 });
    for (let i = 0; i < 3; i++) {
      await env.api.start(me, { process: "Greeting", parameters: { name: `n${i}`, times: 1 } });
    }
    render(<Explorer client={env.client} host={env.host} />);
    const runs = () => screen.getByRole("region", { name: "Runs" });
    await waitFor(() => expect(runs().querySelectorAll("tr[data-run]").length).toBe(2), opts);
    expect(runs().textContent).toMatch(/2 of 3 runs/);
    fireEvent.click(within(runs()).getByRole("button", { name: "More" }));
    await waitFor(() => expect(runs().querySelectorAll("tr[data-run]").length).toBe(3), opts);
    expect(runs().textContent).toMatch(/3 of 3 runs/);
    expect(within(runs()).queryByRole("button", { name: "More" })).toBeNull();
  });
});
