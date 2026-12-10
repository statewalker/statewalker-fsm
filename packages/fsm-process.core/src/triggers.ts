// The `@statewalker/fsm-process.core/triggers` entry: what process code's `triggers/` files import
// (statewalker-root#693). Inside a process bundle the bundler serves this module from the same
// functions' source (definitions/trigger-api.ts), so the import costs no engine code; this entry
// gives authors and hosts its types.
export {
  type DataKey,
  type Emit,
  type ListEntry,
  type ObserveTrigger,
  observe,
  type Proposal,
  type SubscribeTrigger,
  subscribe,
  type TriggerDecl,
  type TriggerView,
  watchFolder,
} from "./definitions/index.ts";
