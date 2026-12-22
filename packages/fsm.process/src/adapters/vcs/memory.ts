// The git layer's memory limits (statewalker-fsm#412): webrun-vcs's `MemoryProfile`
// (statewalker/webrun-vcs#954), handed whole to every repository opened
// (`createGitFilesBackend({ memory })`: the pack set's delta-base cache, the largest object held
// whole, index-pack's caches for the packs a repack installs), to each `writePack` (the delta
// window and cache, the big-file threshold) and to a bundle's `importPack` (the resolved-base
// cache). The functions below are the only place the adapter turns the profile into webrun-vcs
// options.
import { type MemoryProfile, SMALL_HOST_MEMORY_PROFILE } from "@statewalker/vcs-core";

/**
 * webrun-vcs's profile for 128 MB hosts (Durable Objects), defined there: 16 MiB caches and delta
 * window, no delta search over 1 MiB, no oversized delta base kept, objects whole up to 32 MiB.
 */
export const SMALL_HOST_VCS_MEMORY_PROFILE: Readonly<Required<MemoryProfile>> =
  SMALL_HOST_MEMORY_PROFILE;

/** What the git layer may hold in memory; a field left out keeps webrun-vcs's default. */
export type VcsMemoryProfile = MemoryProfile & {
  /**
   * Search deltas when a pack is written (default true). Off, every object is written whole:
   * a larger bundle, no delta window at all.
   */
  deltaSearch?: boolean;
};

/** webrun-vcs's options under `memory`: its profile, when it holds any limit. */
export function backendMemoryOptions(memory: VcsMemoryProfile | undefined): {
  memory?: MemoryProfile;
} {
  if (!memory) return {};
  const { deltaSearch: _deltaSearch, ...profile } = memory;
  return Object.keys(profile).length > 0 ? { memory: profile } : {};
}

/** `writePack`'s options (a bundle's, a repack's) under `memory`. */
export function bundleWriteOptions(memory: VcsMemoryProfile | undefined): {
  deltaSearch: boolean;
  memory?: MemoryProfile;
} {
  return { deltaSearch: memory?.deltaSearch !== false, ...backendMemoryOptions(memory) };
}

/** `importPack`'s options of a bundle's pack under `memory`. */
export const bundleImportOptions = backendMemoryOptions;
