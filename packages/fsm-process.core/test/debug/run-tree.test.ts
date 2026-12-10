// The run tree and the grouped timeline at scale (statewalker-root#664): the instances one
// spawning state spawned of one process form a group ("Part ×120: 97 done, 20 running, 3
// failed"), expanded only on request; a timeline with too many tracks sums its child tracks up
// per group.
import { describe, expect, it } from "vitest";
import type { InstanceSnapshot } from "../../src/core/index.ts";
import { groupTimeline, runTree } from "../../src/debug/run-tree.ts";
import type { TimelineVisit } from "../../src/debug/timeline.ts";

const instance = (
  id: string,
  process: string,
  status: InstanceSnapshot["status"],
  parent?: { instance: string; state: string; visit: number },
): InstanceSnapshot =>
  ({
    instance: id,
    process,
    hash: `h-${process}`,
    step: 1,
    status,
    machine: { path: status === "running" ? [process, "Work"] : [] },
    visits: {},
    variables: {},
    ...(parent ? { parent } : {}),
  }) as InstanceSnapshot;

const spread = (visit = 1) => ({ instance: "root", state: "Spread", visit });

/** A root that spawned 5 Parts in Spread (3 completed, 1 failed, 1 running) and 1 Report. */
const instances = [
  instance("root", "Main", "running"),
  instance("root.1", "Part", "completed", spread()),
  instance("root.2", "Part", "completed", spread()),
  instance("root.3", "Part", "failed", spread()),
  instance("root.4", "Part", "running", spread(2)),
  instance("root.5", "Part", "completed", spread(2)),
  instance("root.6", "Report", "running", { instance: "root", state: "Sum", visit: 1 }),
  instance("root.4.1", "Leaf", "running", { instance: "root.4", state: "Work", visit: 1 }),
];

describe("run tree", () => {
  it("groups the children of one process per spawning state, with counts, collapsed", () => {
    const tree = runTree(instances);
    expect(tree.instance).toBe("root");
    expect(tree.groups).toEqual([
      {
        key: "root|Spread|Part",
        parent: "root",
        state: "Spread",
        process: "Part",
        count: 5,
        counts: { running: 1, completed: 3, failed: 1 },
        label: "Part ×5: 3 done, 1 running, 1 failed",
      },
      {
        key: "root|Sum|Report",
        parent: "root",
        state: "Sum",
        process: "Report",
        count: 1,
        counts: { running: 1 },
        label: "Report ×1: 1 running",
      },
    ]);
  });

  it("expands only the groups asked for, each member with its own groups collapsed", () => {
    const tree = runTree(instances, { expand: ["root|Spread|Part"] });
    const [parts, report] = tree.groups;
    expect(parts.members?.map((m) => [m.instance, m.status])).toEqual([
      ["root.1", "completed"],
      ["root.2", "completed"],
      ["root.3", "failed"],
      ["root.4", "running"],
      ["root.5", "completed"],
    ]);
    expect(parts.members?.[3].groups.map((g) => g.key)).toEqual(["root.4|Work|Leaf"]);
    expect(parts.members?.[3].groups[0].members).toBeUndefined();
    expect(report.members).toBeUndefined();
  });

  it("pages a large group's members", () => {
    const many = [
      instance("root", "Main", "running"),
      ...Array.from({ length: 250 }, (_, i) =>
        instance(`root.${i + 1}`, "Part", "completed", spread()),
      ),
    ];
    const tree = runTree(many, { expand: ["root|Spread|Part"], limit: 100 });
    const [group] = tree.groups;
    expect(group.count).toBe(250);
    expect(group.members).toHaveLength(100);
    expect(group.next).toBe("root.100");
    const page2 = runTree(many, {
      expand: ["root|Spread|Part"],
      limit: 100,
      after: { "root|Spread|Part": "root.100" },
    });
    expect(page2.groups[0].members?.[0].instance).toBe("root.101");
  });
});

describe("grouped timeline", () => {
  const visit = (inst: string, from: number, to?: number): TimelineVisit => ({
    instance: inst,
    state: "Work",
    visit: 1,
    depth: 1,
    from: `s${from}`,
    start: from,
    ...(to !== undefined ? { to: `s${to}`, end: to, duration: to - from } : {}),
  });
  const visits = [
    visit("root", 0),
    visit("root.1", 1, 5),
    visit("root.2", 2, 6),
    visit("root.3", 3),
    visit("root.6", 4, 8),
  ];

  it("keeps every track when they fit", () => {
    const grouped = groupTimeline({ from: "s0", to: "s9", visits }, instances, { maxTracks: 10 });
    expect(grouped.groups).toEqual([]);
    expect(grouped.visits).toEqual(visits);
  });

  it("sums child tracks up per group when there are too many", () => {
    const grouped = groupTimeline({ from: "s0", to: "s9", visits }, instances, { maxTracks: 2 });
    // The root's own track stays; children become one summary per group.
    expect(grouped.visits.map((v) => v.instance)).toEqual(["root"]);
    expect(grouped.groups).toEqual([
      {
        key: "root|Spread|Part",
        process: "Part",
        state: "Spread",
        parent: "root",
        instances: 3,
        visits: 3,
        active: 1,
        start: 1,
        end: 6,
      },
      {
        key: "root|Sum|Report",
        process: "Report",
        state: "Sum",
        parent: "root",
        instances: 1,
        visits: 1,
        active: 0,
        start: 4,
        end: 8,
      },
    ]);
  });
});
