// The step journal's events (statewalker/statewalker-fsm#474): an event a store took stays in what
// every other save writes until that store's own save records the take, so a take answered across
// an isolate and its record are still written together; a store that ends unsaved gives it back.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { filesRunStore, loadStepJournal } from "../../src/core/index.ts";

const event = { type: "go", payload: 1, timestamp: 0 };

describe("the step journal's events", () => {
  it("keeps a taken event until the taking store saves, and skips it for other takes", async () => {
    const { files } = filesRunStore(new MemFilesApi());
    const journal = await loadStepJournal(files, "r1", "root");
    await journal.send(event);
    const a = journal.store("A", 1);
    const b = journal.store("B", 1);
    expect(await a.takeEvent("go")).toEqual(event);
    expect(await b.takeEvent("go")).toBeUndefined();
    // Another visit's save writes the event still there: the take is not recorded yet.
    await b.save();
    expect((await loadStepJournal(files, "r1", "root")).store("C", 1).takeEvent("go")).toEqual(
      event,
    );
    // The taking store's save writes it gone, with its record.
    await a.save();
    expect(
      (await loadStepJournal(files, "r1", "root")).store("C", 1).takeEvent("go"),
    ).toBeUndefined();
  });

  it("gives back what a store took and never saved", async () => {
    const { files } = filesRunStore(new MemFilesApi());
    const journal = await loadStepJournal(files, "r1", "root");
    await journal.send(event);
    const a = journal.store("A", 1);
    expect(await a.takeEvent("go")).toEqual(event);
    a.release();
    expect(await journal.store("B", 1).takeEvent("go")).toEqual(event);
  });
});
