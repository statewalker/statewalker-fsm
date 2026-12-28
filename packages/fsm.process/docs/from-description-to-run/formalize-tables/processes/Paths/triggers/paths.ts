// Paths' one trigger: the WriteCases agent keeps its clock (at: writeDeadline → deadlinePassed), and a table leaf
// cannot route an event its rules do not send, so WriteCases says only that it wrote; CheckCases' table decides.
import { observe } from "@statewalker/fsm.process/triggers";

export const WriteCases = observe({ watch: ["var:written"] }, (d) =>
  Array.isArray(d.get("var:written")) ? "written" : undefined,
);
