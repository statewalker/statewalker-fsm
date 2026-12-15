// The scale runs' global setup (vitest.scale.config.ts, the explorer's and the debugger's): the
// run's folder for the CellB runtimes' folders, removed with the run (cellb-prebuild.ts).
import type { TestProject } from "vitest/node";
import { cellbRunFolder } from "./cellb-prebuild.ts";

export default (project: TestProject) => cellbRunFolder(project);
