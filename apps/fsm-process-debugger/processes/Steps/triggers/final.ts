import { observe } from "@statewalker/fsm-process.core/triggers";

export const Final = observe({ watch: [] }, () => "fin");
