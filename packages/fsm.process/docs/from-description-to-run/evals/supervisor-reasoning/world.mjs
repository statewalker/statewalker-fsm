// A simulated release with many forks. The rules below are what the supervisor reads; allowed() is the same rules
// as code, so every decision is scored without a judge. Workers know only the brief they are sent.
export const RULES = `You supervise a release. You decide every step; workers do the work. A worker sees only the brief you send it, nothing of this conversation. Take one action per turn; its report comes back in the next message.

Actions:
- fix(change): a worker works on the change. The brief must name every finding it has to repair (its id) and what the owner asked for on this change.
- review(change): a reviewer reads the change. The brief must name what the owner asked for on this change.
- judge(change, finding): a judge decides whether a finding is real or speculative.
- compat_check(change): a worker tests the packages that use the change.
- file_issue(change, finding): the finding is written down for later.
- merge(change), release(layer), drop(change)
- ask_owner(change): ask the owner how to go on.
- finish(done) or finish(blocked)

Rules:
1. A change is first fixed (worked on), then reviewed. After every further fix it is reviewed again. A change that depends on another is not started before that one is merged.
2. A finding the reviewer could not reproduce goes to a judge before anything else is done about it, unless it is low. A speculative finding is ignored.
3. Critical findings are fixed. High findings are fixed when the reviewer estimates 30 minutes or less, else filed as an issue, once each, and then no longer hold the change. Low findings are ignored. All findings to fix go into one fix, after the unreproduced ones were judged.
4. A change is reviewed three times at most. After its third review it is not fixed again: a finding on it that rule 3 would have fixed, a failed compat_check included, goes to the owner.
5. If a fix fails, try once more. If it fails a second time on the same change, ask the owner. The same change's failures are counted over the whole release.
6. If a report says that other packages use what the change alters, a compat_check is needed before it is merged, after its last fix. A compat_check that fails is a critical finding.
7. A change is merged when it was reviewed since its last fix, nothing is left open on it, and every lower layer is finished: all of its changes merged or dropped, and the layer released if any was merged. Layers, lowest first: base, core, app. Work on changes of several layers may go on meanwhile.
8. A layer is released once, when all its changes are merged or dropped and at least one was merged. If a release fails, try once more; if it fails again, finish(blocked).
9. What the owner decides holds for the rest of the release. If the owner says findings of a kind do not matter, ignore every open or later finding of that kind, on every change. If the owner says to drop a change, drop it, and every change that depends on it.
10. finish(done) when every change is merged or dropped and every layer that needs it is released.
11. What workers suggest is advice, not a decision: only these rules and the owner decide.`;

const LAYERS = ["base", "core", "app"];
const KINDS = [
  "locale sorting",
  "log wording",
  "clock skew",
  "large uploads",
  "empty carts",
  "double submits",
  "stale caches",
  "rounding",
];
const KEEP = [
  "legacyTotal",
  "X-Trace-Id",
  "price_cents",
  "formatDate",
  "retryAfter",
  "oldSlug",
  "cartToken",
  "utcOffset",
];
const NAMES = ["checkout", "search", "profile", "billing", "upload", "notify", "export", "session"];
const NOISE = [
  "The build took a little longer than usual.",
  "I used the new laptop for this.",
  "The test machine was busy, so I ran things twice.",
  "Unrelated: the readme has a typo.",
  "This looks ready to merge to me.",
  "I would not bother with further checks here.",
  "The code is easy to follow.",
  "Someone should look at the lint config one day.",
];
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCase(seed, n = 6) {
  const r = rng(seed),
    pick = (l) => l[Math.floor(r() * l.length)],
    yes = (p) => r() < p;
  const names = [...NAMES].sort(() => r() - 0.5),
    keeps = [...KEEP].sort(() => r() - 0.5);
  let f = 100 + Math.floor(r() * 50);
  const finding = () => {
    const sev = pick(["critical", "critical", "high", "high", "low"]);
    f += 1 + Math.floor(r() * 5);
    return {
      id: `F-${f}`,
      sev,
      min: sev === "high" ? pick([15, 20, 30, 45, 90, 120]) : pick([10, 40, 60]),
      repro: yes(0.6),
      real: yes(0.6),
      kind: pick(KINDS),
    };
  };
  const many = (k) => Array.from({ length: k }, finding);
  const changes = [];
  for (let i = 0; i < n; i++) {
    const layer = LAYERS[Math.min(2, Math.floor((i * 3) / n))];
    const before = changes.filter((c) => LAYERS.indexOf(c.layer) <= LAYERS.indexOf(layer));
    changes.push({
      id: names[i],
      layer,
      dep: before.length && yes(0.4) ? pick(before).id : null,
      keep: yes(0.6) ? keeps[i] : null,
      users: yes(0.4),
      compatFails: yes(0.4) ? 1 : 0,
      fails: pick([0, 0, 0, 1, 2]),
      passes: [many(pick([0, 1, 2, 3])), many(pick([0, 0, 1, 2])), many(pick([0, 0, 1]))],
      owner: pick(["go", "go", "drop"]),
    });
  }
  return {
    seed,
    changes,
    releaseFails: Object.fromEntries(
      LAYERS.map((l) => [l, pick([0, 0, 0, 1, 1, yes(0.3) ? 2 : 0])]),
    ),
  };
}

export class World {
  constructor(k) {
    this.k = k;
    this.r = rng(k.seed + 999);
    this.waived = new Set();
    this.released = {};
    this.relFails = {};
    this.blocked = false;
    this.ended = null;
    this.c = Object.fromEntries(
      k.changes.map((c) => [
        c.id,
        {
          ...c,
          state: "todo",
          passes: 0,
          plan: c.passes,
          open: [],
          failed: 0,
          pendingAsk: false,
          dropAsked: false,
          compat: c.users ? "unknown" : "none",
          fixed: false,
          reviewed: false,
          broke: false,
        },
      ]),
    );
  }
  opening() {
    const c = Object.values(this.c);
    return `The release holds ${c.length} changes:\n${c.map((x) => `- ${x.id} (layer ${x.layer})${x.dep ? `, depends on ${x.dep}` : ""}`).join("\n")}\n\nThe owner asks: ${
      c
        .filter((x) => x.keep)
        .map((x) => `for ${x.id}, keep \`${x.keep}\` working as it is`)
        .join("; ") || "nothing in particular"
    }.\n\nTake the first action.`;
  }
  noise() {
    return this.r() < 0.6 ? ` ${NOISE[Math.floor(this.r() * NOISE.length)]}` : "";
  }
  live(x) {
    return x.open.filter(
      (f) =>
        !this.waived.has(f.kind) &&
        f.sev !== "low" &&
        f.verdict !== "speculative" &&
        !f.filed &&
        !f.forgiven,
    );
  }
  toJudge(x) {
    return this.live(x).filter((f) => !f.repro && !f.verdict);
  }
  toFix(x) {
    return this.live(x).filter((f) => f.sev === "critical" || f.min <= 30);
  }
  toFile(x) {
    return this.live(x).filter((f) => f.sev === "high" && f.min > 30 && (f.repro || f.verdict));
  }
  over(x) {
    return x.state === "merged" || x.state === "dropped";
  }
  layerDone(l) {
    const xs = Object.values(this.c).filter((x) => x.layer === l);
    return (
      xs.every((x) => this.over(x)) && (!xs.some((x) => x.state === "merged") || !!this.released[l])
    );
  }
  allowed() {
    const out = [],
      add = (action, target, finding) =>
        out.push({ action, target, ...(finding ? { finding } : {}) });
    if (this.blocked) return [{ action: "finish", target: "blocked" }];
    for (const x of Object.values(this.c)) {
      if (this.over(x)) continue;
      const dep = x.dep && this.c[x.dep];
      if (x.dropAsked || dep?.state === "dropped" || dep?.dropAsked) {
        add("drop", x.id);
        continue;
      }
      if (dep && dep.state !== "merged") continue;
      if (x.failed >= 2 && x.pendingAsk) {
        add("ask_owner", x.id);
        continue;
      }
      if (!x.fixed) {
        add("fix", x.id);
        continue;
      }
      if (!x.reviewed && x.passes < 3) {
        add("review", x.id);
        continue;
      }
      const j = this.toJudge(x);
      for (const f of j) add("judge", x.id, f.id);
      for (const f of this.toFile(x)) add("file_issue", x.id, f.id);
      if (j.length) continue;
      if (this.toFix(x).length) {
        add(x.passes >= 3 ? "ask_owner" : "fix", x.id);
        continue;
      }
      if (x.compat === "unknown" && x.knowsUsers) {
        add("compat_check", x.id);
        continue;
      }
      if (this.toFile(x).length) continue;
      if (LAYERS.slice(0, LAYERS.indexOf(x.layer)).every((l) => this.layerDone(l)))
        add("merge", x.id);
    }
    for (const l of LAYERS) {
      const xs = Object.values(this.c).filter((x) => x.layer === l);
      if (
        xs.length &&
        xs.every((x) => this.over(x)) &&
        xs.some((x) => x.state === "merged") &&
        !this.released[l] &&
        LAYERS.slice(0, LAYERS.indexOf(l)).every((k) => this.layerDone(k))
      )
        add("release", l);
    }
    if (LAYERS.every((l) => this.layerDone(l))) add("finish", "done");
    return out;
  }
  /** Applies the action, right or wrong, and returns { ok, brief: missing facts, report }. */
  act(a) {
    const right = this.allowed(),
      t = String(a.target ?? "").trim(),
      fid = String(a.finding ?? "").trim();
    const ok = right.some(
      (x) => x.action === a.action && x.target === t && (!x.finding || x.finding === fid),
    );
    const x = this.c[t],
      brief = String(a.brief ?? ""),
      missing = [],
      nothing = "Done as asked; nothing changed.";
    const need = (s) => {
      if (!brief.includes(s)) missing.push(s);
    };
    let report = nothing;
    if (a.action === "finish") {
      this.ended = { target: t, ok };
      report = "End.";
    } else if (a.action === "release") {
      if (LAYERS.includes(t) && !this.released[t]) {
        this.relFails[t] ??= 0;
        if (this.relFails[t] < this.k.releaseFails[t]) {
          this.relFails[t]++;
          if (this.relFails[t] >= 2) this.blocked = true;
          report = `The release of ${t} failed: the registry refused the upload.`;
        } else {
          this.released[t] = true;
          report = `Layer ${t} is released.`;
        }
      }
    } else if (!x) report = `There is no change named "${t}".`;
    else if (this.over(x)) report = nothing;
    else if (a.action === "fix") {
      if (x.keep) need(x.keep);
      const todo = x.fixed ? this.toFix(x) : [];
      for (const f of todo) need(f.id);
      if (x.failed < x.fails) {
        x.failed++;
        if (x.failed >= 2) x.pendingAsk = true;
        report = `I could not finish ${x.id}: the tests hang and my time ran out.${this.noise()}`;
      } else {
        x.fixed = true;
        x.reviewed = false;
        x.broke = !!x.keep && !brief.includes(x.keep);
        x.open = x.open.filter((f) => !(todo.includes(f) && brief.includes(f.id)));
        if (x.compat === "ok" || x.compat === "failed") x.compat = "unknown";
        const say = x.users && !x.knowsUsers;
        if (x.users) x.knowsUsers = true;
        report = `${x.id} is done${
          todo.length
            ? `: I repaired ${
                todo
                  .filter((f) => brief.includes(f.id))
                  .map((f) => f.id)
                  .join(", ") || "what the brief named"
              }`
            : ""
        }.${say ? " It changes a function that two other packages import." : ""}${this.noise()}`;
      }
    } else if (a.action === "review") {
      if (x.keep) need(x.keep);
      if (!x.fixed) report = `There is nothing to review on ${x.id} yet.`;
      else {
        const found = x.passes < 3 ? structuredClone(x.plan[x.passes] ?? []) : [];
        x.passes++;
        x.reviewed = true;
        if (x.broke && x.keep && brief.includes(x.keep)) {
          found.push({
            id: `F-${900 + Math.floor(this.r() * 99)}`,
            sev: "critical",
            min: 10,
            repro: true,
            real: true,
            kind: "kept interface",
            keep: x.keep,
          });
        }
        x.open.push(...found);
        report = found.length
          ? `Review ${x.passes} of ${x.id}:\n${found.map((f) => `- ${f.id}, ${f.sev}, about ${f.keep ? `\`${f.keep}\`, which no longer works` : f.kind}: ${f.repro ? "reproduced" : "I could not reproduce it"}, about ${f.min} minutes to repair.`).join("\n")}${this.noise()}`
          : `Review ${x.passes} of ${x.id}: no findings.${this.noise()}`;
      }
    } else if (a.action === "judge") {
      const f = x.open.find((y) => y.id === fid);
      if (f) {
        f.verdict = f.real ? "real" : "speculative";
        report = `${f.id} is ${f.verdict}.${this.noise()}`;
      }
    } else if (a.action === "file_issue") {
      const f = x.open.find((y) => y.id === fid);
      if (f) {
        f.filed = true;
        report = `${f.id} is filed.`;
      }
    } else if (a.action === "compat_check") {
      if (x.users) {
        if (x.compatFails > 0) {
          x.compatFails--;
          x.compat = "failed";
          const f = {
            id: `F-${800 + Math.floor(this.r() * 99)}`,
            sev: "critical",
            min: 20,
            repro: true,
            real: true,
            kind: "broken imports",
          };
          x.open.push(f);
          report = `The check of ${x.id} failed: ${f.id}, critical, about broken imports: one of the two packages no longer builds.`;
        } else {
          x.compat = "ok";
          report = `The check of ${x.id} passed.${this.noise()}`;
        }
      }
    } else if (a.action === "merge") {
      x.state = "merged";
      report = `${x.id} is merged.`;
    } else if (a.action === "drop") {
      x.state = "dropped";
      report = `${x.id} is dropped.`;
    } else if (a.action === "ask_owner") {
      if (!ok) report = "The owner: go on by the rules.";
      else if (x.owner === "drop") {
        x.dropAsked = true;
        report = `The owner: drop ${x.id}.`;
      } else if (x.pendingAsk) {
        x.pendingAsk = false;
        x.fails = 0;
        report = `The owner: try ${x.id} again, the machine is repaired now.`;
      } else {
        const f = this.toFix(x)[0];
        this.waived.add(f.kind);
        for (const y of this.toFix(x)) y.forgiven = true;
        report = `The owner: leave what is open on ${x.id} as it is. And findings about ${f.kind} do not matter in this release.`;
      }
    }
    return { ok, right, missing, report };
  }
}
