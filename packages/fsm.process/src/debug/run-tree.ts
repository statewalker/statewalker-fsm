// The run tree and the grouped timeline at scale (statewalker-root#664): what the debugger's Run
// tree and Timeline panels project for runs with many instances. The instances one spawning state
// spawned of one process form a group, summed up ("Part ×120: 97 done, 20 running, 3 failed") and
// expanded only on request, a page of members at a time; a timeline with more tracks than fit
// sums its child tracks up per group. Computed engine-side from the run's instances, never stored.
import { compareInstances, type InstanceSnapshot, ROOT_INSTANCE } from "../core/index.ts";
import type { Timeline, TimelineVisit } from "./timeline.ts";

/**
 * What the run tree and the timeline's groups need of an instance (#279): the instance index
 * gives it for every instance without its snapshot (an ended one from the run's ended-instances
 * summary); a snapshot has it too.
 */
export type InstanceInfo = Pick<
  InstanceSnapshot,
  "instance" | "process" | "hash" | "status" | "parent"
> & {
  machine: Pick<InstanceSnapshot["machine"], "path">;
};

/** How an instance stands in a group's counts: an ended status, running, or waiting its turn. */
export type MemberStatus = InstanceSnapshot["status"] | "waiting";

/** The instances one spawning state of a parent spawned of one process. */
export type RunTreeGroup = {
  /** `<parent>|<spawning state>|<process>`: what `expand` names. */
  key: string;
  parent: string;
  state: string;
  process: string;
  count: number;
  counts: Partial<Record<MemberStatus, number>>;
  /** "Part ×120: 97 done, 20 running, 3 failed". */
  label: string;
  /** Its members (a page of them), when the group is expanded. */
  members?: RunTreeNode[];
  /** The last member of the page, when more follow (`after` reads on from it). */
  next?: string;
};

/** One instance of the tree, with the groups of the children it spawned. */
export type RunTreeNode = {
  instance: string;
  process: string;
  status: MemberStatus;
  /** Its active path (empty once it ended). */
  path: string[];
  groups: RunTreeGroup[];
};

export type RunTreeOptions = {
  /** The groups to expand, by key. */
  expand?: Iterable<string>;
  /** Members per expanded group (100). */
  limit?: number;
  /** For a group, the member after which its page starts. */
  after?: Record<string, string>;
};

const DEFAULT_LIMIT = 100;

/** The order and words of a group's counts in its label. */
const LABELS: Array<[MemberStatus, string]> = [
  ["completed", "done"],
  ["running", "running"],
  ["waiting", "waiting"],
  ["failed", "failed"],
  ["cancelled", "cancelled"],
  ["terminated", "terminated"],
];

const statusOf = (s: InstanceInfo): MemberStatus =>
  s.status === "running" && !s.machine.path.length ? "waiting" : s.status;

/** The key of the group an instance belongs to; undefined for the root. */
export const groupKeyOf = (s: InstanceInfo): string | undefined =>
  s.parent ? `${s.parent.instance}|${s.parent.state}|${s.process}` : undefined;

/** The groups of a run's instances, by parent, each in spawn order. */
function groupsByParent(instances: InstanceInfo[]) {
  const sorted = [...instances].sort((a, b) => compareInstances(a.instance, b.instance));
  const byParent = new Map<string, Map<string, InstanceInfo[]>>();
  for (const s of sorted) {
    const key = groupKeyOf(s);
    if (!key || !s.parent) continue;
    let groups = byParent.get(s.parent.instance);
    if (!groups) {
      groups = new Map();
      byParent.set(s.parent.instance, groups);
    }
    const members = groups.get(key) ?? [];
    members.push(s);
    groups.set(key, members);
  }
  return byParent;
}

/** The run tree from its root, its groups collapsed but those `expand` names. */
export function runTree(instances: InstanceInfo[], options: RunTreeOptions = {}): RunTreeNode {
  const expand = new Set(options.expand ?? []);
  const limit = options.limit ?? DEFAULT_LIMIT;
  const byParent = groupsByParent(instances);
  const node = (s: InstanceInfo): RunTreeNode => ({
    instance: s.instance,
    process: s.process,
    status: statusOf(s),
    path: [...s.machine.path],
    groups: [...(byParent.get(s.instance) ?? new Map<string, InstanceInfo[]>())].map(
      ([key, members]) => group(key, members),
    ),
  });
  const group = (key: string, members: InstanceInfo[]): RunTreeGroup => {
    const first = members[0];
    const counts: Partial<Record<MemberStatus, number>> = {};
    for (const m of members) counts[statusOf(m)] = (counts[statusOf(m)] ?? 0) + 1;
    const parts = LABELS.filter(([status]) => counts[status]).map(
      ([status, word]) => `${counts[status]} ${word}`,
    );
    const out: RunTreeGroup = {
      key,
      parent: first.parent?.instance as string,
      state: first.parent?.state as string,
      process: first.process,
      count: members.length,
      counts,
      label: `${first.process} ×${members.length}: ${parts.join(", ")}`,
    };
    if (expand.has(key)) {
      const after = options.after?.[key];
      const start = after === undefined ? 0 : members.findIndex((m) => m.instance === after) + 1;
      const page = members.slice(start, start + limit);
      out.members = page.map(node);
      if (start + limit < members.length) out.next = page[page.length - 1].instance;
    }
    return out;
  };
  const root = instances.find((s) => s.instance === ROOT_INSTANCE);
  if (!root) throw new Error("the run has no root instance");
  return node(root);
}

/** A group's tracks of a timeline, summed up. */
export type TimelineGroup = {
  key: string;
  process: string;
  state: string;
  parent: string;
  /** Its instances with visits in the window, and their visits. */
  instances: number;
  visits: number;
  /** Visits still active. */
  active: number;
  /** The earliest start and the latest end of its visits (ms since the epoch). */
  start: number;
  end?: number;
};

export type GroupedTimeline = Timeline & { groups: TimelineGroup[] };

/**
 * A timeline with at most `maxTracks` instance tracks: when it has more, the tracks of child
 * instances are summed up per group, and only the root's own visits stay.
 */
export function groupTimeline(
  timeline: Timeline,
  instances: InstanceInfo[],
  options: { maxTracks: number },
): GroupedTimeline {
  const tracks = new Set(timeline.visits.map((v) => v.instance));
  if (tracks.size <= options.maxTracks) return { ...timeline, groups: [] };
  const byInstance = new Map(instances.map((s) => [s.instance, s]));
  const kept: TimelineVisit[] = [];
  const groups = new Map<string, TimelineGroup & { members: Set<string> }>();
  for (const visit of timeline.visits) {
    const s = byInstance.get(visit.instance);
    const key = s && groupKeyOf(s);
    if (!s?.parent || !key) {
      kept.push(visit);
      continue;
    }
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        process: s.process,
        state: s.parent.state,
        parent: s.parent.instance,
        instances: 0,
        visits: 0,
        active: 0,
        start: visit.start,
        members: new Set(),
      };
      groups.set(key, group);
    }
    group.members.add(visit.instance);
    group.instances = group.members.size;
    group.visits++;
    if (visit.end === undefined) group.active++;
    else group.end = Math.max(group.end ?? visit.end, visit.end);
    group.start = Math.min(group.start, visit.start);
  }
  const ordered = [...groups.values()].map(({ members: _members, ...g }) => g);
  return { ...timeline, visits: kept, groups: ordered };
}
