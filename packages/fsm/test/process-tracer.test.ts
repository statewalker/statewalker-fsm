import { FsmProcess } from "../src/core/fsm-process.ts";
import { FsmProcessSync } from "../src/core/fsm-process-sync.ts";
import { getPrinter, setProcessPrinter } from "../src/trace/printer.ts";
import { setProcessTracer, setStateTracer } from "../src/trace/tracer.ts";
import { describe, expect, it } from "./deps.ts";
import config from "./process.ProductCatalog.ts";

describe("newProcessLogger", () => {
  function newPrintChecker() {
    const lines: unknown[][] = [];
    return [
      (...args: unknown[]) => lines.push(args),
      (...control: string[]) => expect(lines.map((items) => items.join(""))).toEqual(control),
    ] as const;
  }

  it("should track transitions between states", async () => {
    const [print, checkLines] = newPrintChecker();
    const process = new FsmProcess(config);
    setProcessPrinter(process, {
      print,
      lineNumbers: true,
    });
    setProcessTracer(process);

    await process.dispatch("start");
    checkLines(
      '[1]<App event="start">',
      '[2]  <ProductCatalog event="start">',
      '[3]    <ProductList event="start">',
    );

    await process.dispatch("showBasket");
    checkLines(
      '[1]<App event="start">',
      '[2]  <ProductCatalog event="start">',
      '[3]    <ProductList event="start">',
      '[4]    </ProductList> <!-- event="showBasket" -->',
      '[5]  </ProductCatalog> <!-- event="showBasket" -->',
      '[6]  <ProductBasket event="showBasket">',
      '[7]    <ShowSelectedProducts event="showBasket">',
    );

    await process.dispatch("back");
    checkLines(
      '[1]<App event="start">',
      '[2]  <ProductCatalog event="start">',
      '[3]    <ProductList event="start">',
      '[4]    </ProductList> <!-- event="showBasket" -->',
      '[5]  </ProductCatalog> <!-- event="showBasket" -->',
      '[6]  <ProductBasket event="showBasket">',
      '[7]    <ShowSelectedProducts event="showBasket">',
      '[8]    </ShowSelectedProducts> <!-- event="back" -->',
      '[9]  </ProductBasket> <!-- event="back" -->',
      '[10]  <ProductCatalog event="back">',
      '[11]    <ProductList event="back">',
    );

    await process.dispatch("exit");
    checkLines(
      '[1]<App event="start">',
      '[2]  <ProductCatalog event="start">',
      '[3]    <ProductList event="start">',
      '[4]    </ProductList> <!-- event="showBasket" -->',
      '[5]  </ProductCatalog> <!-- event="showBasket" -->',
      '[6]  <ProductBasket event="showBasket">',
      '[7]    <ShowSelectedProducts event="showBasket">',
      '[8]    </ShowSelectedProducts> <!-- event="back" -->',
      '[9]  </ProductBasket> <!-- event="back" -->',
      '[10]  <ProductCatalog event="back">',
      '[11]    <ProductList event="back">',
      '[12]    </ProductList> <!-- event="exit" -->',
      '[13]  </ProductCatalog> <!-- event="exit" -->',
      '[14]</App> <!-- event="exit" -->',
    );
  });

  it("should be able to add a prefix to all lines", async () => {
    const [print, checkLines] = newPrintChecker();
    const process = new FsmProcess(config);
    setProcessPrinter(process, {
      prefix: "abc",
      print,
      lineNumbers: true,
    });
    setProcessTracer(process);

    await process.dispatch("start");
    checkLines(
      'abc[1]<App event="start">',
      'abc[2]  <ProductCatalog event="start">',
      'abc[3]    <ProductList event="start">',
    );

    await process.dispatch("showBasket");
    checkLines(
      'abc[1]<App event="start">',
      'abc[2]  <ProductCatalog event="start">',
      'abc[3]    <ProductList event="start">',
      'abc[4]    </ProductList> <!-- event="showBasket" -->',
      'abc[5]  </ProductCatalog> <!-- event="showBasket" -->',
      'abc[6]  <ProductBasket event="showBasket">',
      'abc[7]    <ShowSelectedProducts event="showBasket">',
    );

    await process.dispatch("back");
    checkLines(
      'abc[1]<App event="start">',
      'abc[2]  <ProductCatalog event="start">',
      'abc[3]    <ProductList event="start">',
      'abc[4]    </ProductList> <!-- event="showBasket" -->',
      'abc[5]  </ProductCatalog> <!-- event="showBasket" -->',
      'abc[6]  <ProductBasket event="showBasket">',
      'abc[7]    <ShowSelectedProducts event="showBasket">',
      'abc[8]    </ShowSelectedProducts> <!-- event="back" -->',
      'abc[9]  </ProductBasket> <!-- event="back" -->',
      'abc[10]  <ProductCatalog event="back">',
      'abc[11]    <ProductList event="back">',
    );
  });

  // #81: the disposer used to remove only the `onStateCreate` hook, so the states
  // already created (the active stack) kept tracing after the call.
  it("the disposer stops the states it already set up", async () => {
    const lines: string[] = [];
    const process = new FsmProcess(config);
    const stop = setProcessTracer(process, (...args) => lines.push(args.join("")));

    await process.dispatch("start");
    expect(lines).toEqual([
      '<App event="start">',
      '<ProductCatalog event="start">',
      '<ProductList event="start">',
    ]);

    stop();
    await process.dispatch("showBasket");
    await process.dispatch("exit");
    expect(lines).toHaveLength(3);
  });

  it("the disposer stops the states it already set up (sync engine)", () => {
    const lines: string[] = [];
    const process = new FsmProcessSync(config);
    const stop = setProcessTracer(process, (...args) => lines.push(args.join("")));
    process.dispatch("start");
    expect(lines).toHaveLength(3);
    stop();
    process.dispatch("showBasket");
    process.dispatch("exit");
    expect(lines).toHaveLength(3);
  });

  it("a second tracer keeps tracing after the first is disposed", async () => {
    const first: string[] = [];
    const second: string[] = [];
    const process = new FsmProcess(config);
    const stop = setProcessTracer(process, (...args) => first.push(args.join("")));
    setProcessTracer(process, (...args) => second.push(args.join("")));
    await process.dispatch("start");
    stop();
    await process.dispatch("showBasket");
    expect(first).toHaveLength(3);
    expect(second).toEqual([
      '<App event="start">',
      '<ProductCatalog event="start">',
      '<ProductList event="start">',
      '</ProductList> <!-- event="showBasket" -->',
      '</ProductCatalog> <!-- event="showBasket" -->',
      '<ProductBasket event="showBasket">',
      '<ShowSelectedProducts event="showBasket">',
    ]);
  });

  it("setStateTracer returns a disposer for that state", async () => {
    const lines: string[] = [];
    const process = new FsmProcess(config);
    process.onStateCreate((state) => {
      if (state.key !== "ProductCatalog") return;
      const stop = setStateTracer(state, (...args) => lines.push(args.join("")));
      state.onEnter(stop);
    });
    await process.dispatch("start");
    await process.dispatch("showBasket");
    expect(lines).toEqual(['<ProductCatalog event="start">']);
  });

  // #81: `getPrinter(state)` is the process's printer; no per-state printer exists.
  it("getPrinter(state) returns the process printer, else console.log", async () => {
    const process = new FsmProcess(config);
    const seen: unknown[] = [];
    process.onStateCreate((state) => {
      seen.push(getPrinter(state));
    });
    await process.dispatch("start");
    expect(seen.every((p) => p === console.log)).toBe(true);
  });
});
