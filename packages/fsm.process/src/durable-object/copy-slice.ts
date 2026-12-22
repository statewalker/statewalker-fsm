// How much of a shallow copy one alarm completes (statewalker-fsm#492), the one setting of it: at
// most about 8 MiB of objects, or 64 commits deepened, in one request between objects; a slice
// that failed (an unreachable original) is tried again after `retryMs`. Measured on
// `proto/415-lifecycle` at 150 MiB: at most 0.43 s wall, 0.74 s CPU and 45 MiB per 8 MiB slice.
import type { CopySlice } from "../history/index.ts";

export type CopySlicePolicy = CopySlice & { retryMs: number };

export const COPY_SLICE: CopySlicePolicy = {
  bytes: 8 * 1024 * 1024,
  commits: 64,
  retryMs: 5_000,
};
