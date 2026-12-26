// Formalize's one trigger: the Check agent keeps its clock (at: checkDeadline → deadlinePassed), and a table leaf
// cannot route an event its rules do not send, so Check says only that it ran; CheckOutput's table checks its files.
import { observe } from "@statewalker/fsm.process/triggers";

export const Check = observe({ watch: ["state:visit"] }, () => "written");
