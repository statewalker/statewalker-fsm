// The git layer's memory limits (statewalker-fsm#412). The fields mirror webrun-vcs's
// `MemoryProfile` (statewalker/webrun-vcs#954), mapped here onto the separate options the
// published webrun-vcs takes. Once a webrun-vcs release with `MemoryProfile` is in the catalog,
// this profile is passed to it whole, and `deltaBaseCache` (the pack set's delta-base cache,
// 96 MiB by default) joins it.

/** What the git layer may hold in memory; a field left out keeps webrun-vcs's default. */
export type VcsMemoryProfile = {
  /**
   * Search deltas when a bundle is written (default true). Off, every object is written whole:
   * a larger bundle, no delta window at all.
   */
  deltaSearch?: boolean;
  /** Bytes the bundle's delta search window may hold (webrun-vcs: 256 MiB). */
  deltaWindow?: number;
  /** Bytes of computed deltas the bundle's writer keeps until written (webrun-vcs: 16 MiB). */
  deltaCache?: number;
  /** Blobs larger than this are written whole, never delta-searched (webrun-vcs: 50 MiB). */
  bigFileThreshold?: number;
  /** Bytes of resolved bases kept while a bundle's pack is imported (webrun-vcs: 32 MiB). */
  resolvedBaseCache?: number;
};

/** `writePack`'s options of a bundle under `memory`. */
export function bundleWriteOptions(memory: VcsMemoryProfile | undefined): {
  deltaSearch: boolean | { windowMemory?: number; deltaCacheSize?: number };
  bigFileThreshold?: number;
} {
  if (memory?.deltaSearch === false) return { deltaSearch: false };
  const search = {
    ...(memory?.deltaWindow !== undefined ? { windowMemory: memory.deltaWindow } : {}),
    ...(memory?.deltaCache !== undefined ? { deltaCacheSize: memory.deltaCache } : {}),
  };
  return {
    deltaSearch: Object.keys(search).length > 0 ? search : true,
    ...(memory?.bigFileThreshold !== undefined
      ? { bigFileThreshold: memory.bigFileThreshold }
      : {}),
  };
}

/** `importPack`'s options of a bundle's pack under `memory`. */
export function bundleImportOptions(memory: VcsMemoryProfile | undefined): {
  baseCacheBytes?: number;
} {
  return memory?.resolvedBaseCache !== undefined
    ? { baseCacheBytes: memory.resolvedBaseCache }
    : {};
}

/**
 * `repack`'s options of a run repository under `memory` (statewalker-fsm#414): its delta search
 * bounded as a bundle's, and no bitmap or server info written (more stored files, nothing reads them).
 */
export function repackOptions(
  memory: VcsMemoryProfile | undefined,
): ReturnType<typeof bundleWriteOptions> & { writeBitmaps: false; updateServerInfo: false } {
  return { ...bundleWriteOptions(memory), writeBitmaps: false, updateServerInfo: false };
}
