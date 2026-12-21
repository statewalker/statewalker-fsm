// A files API whose calls yield, for the races a synchronous in-memory store never shows.
const tick = () => new Promise((resolve) => setImmediate(resolve));
const slowTick = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The files API with every call yielding to the event loop before and after it gives its result,
 * as a store over a database or the network does (statewalker-fsm#476). A listing waits a timer
 * turn before each entry (slower than the rest, as a scan is), everything else an immediate.
 */
export function yielding<T extends object>(files: T): T {
  return new Proxy(files, {
    get(target, key) {
      const value = Reflect.get(target, key);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        const result = value.apply(target, args);
        if (result && typeof result[Symbol.asyncIterator] === "function") {
          return (async function* () {
            const wait = key === "list" ? slowTick : tick;
            await wait();
            for await (const item of result) {
              yield item;
              await wait();
            }
          })();
        }
        if (result && typeof result.then === "function") {
          // Settled at once (a refusal is never left unhandled for a turn), given a turn later.
          const outcome = Promise.resolve(result).then(
            (value) => ({ ok: true as const, value }),
            (error: unknown) => ({ ok: false as const, error }),
          );
          return (async () => {
            await tick();
            const settled = await outcome;
            await tick();
            if (!settled.ok) throw settled.error;
            return settled.value;
          })();
        }
        return result;
      };
    },
  });
}
