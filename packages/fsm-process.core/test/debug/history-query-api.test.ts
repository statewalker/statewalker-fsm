// History queries on the engine API (statewalker-root#647): named queries over a run's history,
// within the host's limits, which a query only narrows.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { createEngineApi, ENGINE_API_METHODS } from "../../src/debug/index.ts";
import { createHistory, HistoryQueryLimitError } from "../../src/history/index.ts";
import { engineFor, user } from "../helpers.ts";

/** `Count` loops `rounds` times in its `Loop` state, counting in `n`, then ends. */
const countLibrary = (rounds: number) =>
  chartLibrary(
    "Count",
    {
      transitions: [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "done", ""],
      ],
      states: [
        {
          key: "Loop",
          outputs: { variables: [{ name: "n", description: "The count." }] },
          events: { again: "Once more.", done: "Counted." },
        },
      ],
    },
    {
      "triggers/loop.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < ${rounds} ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );

async function endedRun(rounds: number, queryLimits?: { maxEntries: number }) {
  const store = filesRunStore(new MemFilesApi());
  const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
  const setup = await engineFor(countLibrary(rounds), {
    runStore: store,
    extensions: () => [history.extension],
  });
  const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
  await handle.finished;
  await history.settled("r1");
  const api = createEngineApi({
    engine: setup.engine,
    history,
    ...(queryLimits ? { queryLimits } : {}),
  });
  const entries = (await api.history(user, "r1")).entries;
  return { api, entries };
}

describe("history queries on the engine API", () => {
  it("is one of the API's operations", () => {
    expect(ENGINE_API_METHODS).toContain("query");
  });

  it("answers the named queries over a run's history", async () => {
    const { api, entries } = await endedRun(5);
    const visits = await api.query(user, "r1", { name: "visits", state: "Loop" });
    expect(visits.rows.map((r) => r.visit)).toEqual([1, 2, 3, 4, 5]);
    expect(visits.rows.every((r) => r.instance === "root" && r.to !== undefined)).toBe(true);

    const last = await api.query(user, "r1", {
      name: "lastWrite",
      instance: "root",
      variable: "n",
      at: visits.rows[2].from,
    });
    expect(last.rows).toHaveLength(1);
    // The step that entered the third visit assigned the count of the two before it.
    expect(last.rows[0].value).toBe(2);
    expect(entries.some((e) => e.stamp === last.rows[0].stamp)).toBe(true);

    const alive = await api.query(user, "r1", { name: "alive", at: visits.rows[0].from });
    expect(alive.rows.map((r) => r.instance)).toEqual(["root"]);
    expect((await api.query(user, "r1", { name: "alive" })).rows).toEqual([]);
  });

  it("runs within the host's limits, which a query may narrow but not raise", async () => {
    const { api, entries } = await endedRun(5, { maxEntries: 8 });
    expect(entries.length).toBeGreaterThan(8);
    const refused = await api
      .query(user, "r1", { name: "visits", state: "Loop" }, { maxEntries: 10 ** 6 })
      .catch((e) => e);
    expect(refused).toBeInstanceOf(HistoryQueryLimitError);
    expect(refused.limit).toBe("TooManyEntries");

    const wide = (await endedRun(5)).api;
    const facts = await wide
      .query(user, "r1", { name: "visits", state: "Loop" }, { maxFacts: 5 })
      .catch((e) => e);
    expect(facts.limit).toBe("TooManyFacts");
  });

  it("refuses an instance the run has not, and a query it does not name", async () => {
    const { api } = await endedRun(2);
    await expect(
      api.query(user, "r1", { name: "visits", state: "Loop", instance: "../x" }),
    ).rejects.toThrow();
    await expect(api.query(user, "r1", { name: "drop" } as never)).rejects.toThrow(TypeError);
    await expect(api.query(user, "nope", { name: "alive" })).rejects.toThrow();
  });
});
