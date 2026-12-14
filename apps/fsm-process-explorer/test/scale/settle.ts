// The browser settling after a seed (statewalker-fsm#264): the scale tests write hundreds of MB
// into the context's OPFS through a seed page. The first page the context opens after that page
// closes takes 1.2-1.5 s to open (Chromium tearing the seed page down; 0.02 s after), and the
// app opened then measured that, not itself. The tests probe until opening a page is fast several
// times in a row. (An OPFS write and read stays fast throughout: it is not the storage.)

export type SettleOptions = {
  /** A probe answering under this many ms is fast (200). */
  fastMs?: number;
  /** Fast probes in a row that make the browser settled (2). */
  times?: number;
  /** Waits between two probes (200 ms). */
  pauseMs?: number;
  /** Gives up after this long, settled or not (60 s). */
  capMs?: number;
};

/** Settles: resolves the probes' times and whether they settled within the cap. */
export async function settle(
  probe: () => Promise<number>,
  options: SettleOptions = {},
): Promise<{ settled: boolean; probes: number[] }> {
  const { fastMs = 200, times = 2, pauseMs = 200, capMs = 60_000 } = options;
  const begin = performance.now();
  const probes: number[] = [];
  let fast = 0;
  for (;;) {
    const ms = await probe();
    probes.push(ms);
    fast = ms < fastMs ? fast + 1 : 0;
    if (fast >= times) return { settled: true, probes };
    if (performance.now() - begin >= capMs) return { settled: false, probes };
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
}
