import { observe } from "@statewalker/fsm-process.core/triggers";

export const Prep = observe({ watch: [] }, () => "go");
