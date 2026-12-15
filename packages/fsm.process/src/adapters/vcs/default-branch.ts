// The branch a run repository's history is on, and a run archive's HEAD names: one definition,
// read by the repository (webrun-vcs.ts) and the archive (bundle.ts), which import each other.
export const DEFAULT_BRANCH = "main";
export const DEFAULT_BRANCH_REF = `refs/heads/${DEFAULT_BRANCH}`;
