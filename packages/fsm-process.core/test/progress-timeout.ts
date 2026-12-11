// A timeout on progress rather than on a whole run: a run of many tests in one place (a Worker
// running every scenario) fails when one of them hangs, however slow the runner makes the whole.

/** Calls `stalled` once when `progress` is not called for `ms`; `stop` ends it. */
export function progressTimeout(ms: number, stalled: (error: Error) => void) {
  let last: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const after = last === undefined ? "the start" : `"${last}"`;
      stalled(new Error(`no progress in ${ms} ms after ${after}`));
    }, ms);
  };
  arm();
  return {
    /** One more step done, named for the error a stall gives. */
    progress(name: string) {
      last = name;
      arm();
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
