// Lane's handlers: the wait's starting record and the lane's result to the shared data.
// Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};
type Issue = { ref: string; number: number; title?: string };

const safe = (repo: string) => repo.replace("/", "__");

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path); // read first: an existing file is overwritten only with its current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

// The lane's result on every exit, and the released marker the higher layers wait on.
export async function Record(ctx: Ctx) {
  const v = ctx.variables;
  const issues: Issue[] = v.issues ?? [];
  const landed: { ref: string; pr: number; mergeSha: string }[] = v.landedList ?? [];
  const held: { what: string; pr: number; steps: string; commentId: string }[] = v.heldList ?? [];
  const position = Number(v.position ?? 0);
  const atVersion = v.kind === "version";
  const out = issues.map((i, n) => {
    const l = landed.find((x) => x.ref === i.ref);
    if (l) return { ref: i.ref, title: i.title, pr: l.pr, state: "merged", mergeSha: l.mergeSha };
    if (!atVersion && n === position) {
      const h = held.find((x) => x.what === i.ref);
      if (h) return { ref: i.ref, title: i.title, pr: h.pr, state: "waitingOnHuman", steps: h.steps };
      if (v.laneEnd === "notDone") return { ref: i.ref, title: i.title, pr: v.pr ?? null, state: "notDone", steps: v.stopReason };
    }
    return { ref: i.ref, title: i.title, pr: null, state: "notStarted" };
  });
  const versionHold = held.find((x) => x.what === "the version pull request");
  const r = v.releaseResult;
  const release = r
    ? { status: r.status, pr: v.pr, versions: r.versions, steps: r.steps, packages: r.packages }
    : versionHold
      ? { status: "held", pr: versionHold.pr, steps: versionHold.steps }
      : atVersion && v.laneEnd === "notDone"
        ? { status: "notDone", pr: v.pr ?? null, steps: v.stopReason }
        : { status: "notStarted" };
  const result = {
    repo: v.repo, round: Number(v.round), branch: v.branch, end: v.laneEnd,
    issues: out, release,
    remaining: v.laneEnd === "blocked" ? issues.slice(position + 1) : [],
    filed: v.filedAll ?? [], gateFixes: v.gateFixes ?? [], stopReason: v.stopReason ?? "",
  };
  await put(ctx, `lanes/${safe(v.repo)}.json`, JSON.stringify(result, null, 2));
  await put(ctx, `released/${safe(v.repo)}--${release.status === "released" ? "ok" : "failed"}.json`, JSON.stringify({ repo: v.repo, round: Number(v.round), status: release.status }));
  v.recorded = `lanes/${safe(v.repo)}.json@${ctx.visit}`;
}
