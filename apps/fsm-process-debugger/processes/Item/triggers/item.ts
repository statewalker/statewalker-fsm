import { observe } from "@statewalker/fsm-process.core/triggers";

export const Work = observe({ watch: [] }, () => "done");
