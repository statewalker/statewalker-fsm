// The surface of an input request, as clients see it: its surface id and the paths of its data
// model. Built and parsed only here; views, answerers, hosts and the file transfers import them.
import { pointer, unpointer } from "../core/index.ts";

/** The id of a surface's root component, which A2UI renders first. */
export const SURFACE_ROOT = "root";

/** The address people give an open request by (the CLI's `open:` lines, a host's `answer`): `instance/state/key`. */
export const requestAddressOf = (instance: string, record: { state: string; key: string }) =>
  `${instance}/${record.state}/${record.key}`;

/** The surface id of a record of state data: `<instance>/<state>/<visit>/<key>`. */
export const surfaceIdOf = (
  instance: string,
  record: { state: string; visit: number; key: string },
) => `${instance}/${record.state}/${record.visit}/${record.key}`;

/** The parts of a surface id; undefined when it is not one. */
export function parseSurfaceId(
  surface: string,
): { instance: string; state: string; visit: number; key: string } | undefined {
  const parts = surface.split("/");
  if (parts.length !== 4 || !/^[1-9][0-9]*$/.test(parts[2]) || parts.some((p) => !p)) {
    return undefined;
  }
  return { instance: parts[0], state: parts[1], visit: Number(parts[2]), key: parts[3] };
}

/** The paths of a request surface's data model. */
export const REQUEST_PATHS = {
  /** What the client writes to answer. */
  answer: "/answer",
  /** Where the drafts of the answer's properties are, one per property (`requestDraftPath`). */
  draft: "/draft",
  /** Why it declined. */
  declineReason: "/decline/reason",
  /** The request's display blocks. */
  display: "/request/display",
  status: "/request/status",
  answeredBy: "/request/answeredBy",
  answeredAt: "/request/answeredAt",
} as const;

/** The display blocks of a view surface (`show`). */
export const BLOCKS_PATH = "/blocks";

const DRAFT = `${REQUEST_PATHS.draft}/`;

/** Where a request surface holds the draft of an answer property. */
export const requestDraftPath = (property: string) => `${DRAFT}${pointer(property)}`;

/** The answer property of a draft path; the field itself when it is not one. */
export const draftPropertyOf = (field: string) =>
  field.startsWith(DRAFT) ? unpointer(field.slice(DRAFT.length)) : field;
