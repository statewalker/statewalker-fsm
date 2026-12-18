// The Cloudflare Workflows API, as the FSM engine offers it (statewalker/statewalker-root#884): the
// step API a state handler gets (`ctx.step`) and the instance API a run is driven through. The
// shapes are Cloudflare's, taken from workerd v1.20261207.1 (Apache-2.0):
//   - types/defines/workflows.d.ts (`Workflow`, `WorkflowInstance`, `InstanceStatus`,
//     `WorkflowInstanceCreateOptions`, `WorkflowInstanceRestartOptions`, the instance events);
//   - src/workerd/server/workflows/workflows.js (the open-source engine: the step config, its
//     defaults and the callback's context, W:198-248 and W:748-957);
// and from https://developers.cloudflare.com/workflows/build/workers-api/ (`WorkflowEvent`,
// `WorkflowStep`, `WorkflowStepConfig`). Workflow code written against these types runs unchanged
// on Cloudflare, on workerd and inside an FSM state.

/** `<n> <unit>[s]` or milliseconds (workflows.d.ts `WorkflowSleepDuration`; W:68-79). */
export type WorkflowDurationLabel =
  | "millisecond"
  | "second"
  | "minute"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "year";

export type WorkflowSleepDuration = `${number} ${WorkflowDurationLabel}${"s" | ""}` | number;

export type WorkflowDelayDuration = WorkflowSleepDuration;
export type WorkflowTimeoutDuration = WorkflowSleepDuration;
export type WorkflowRetentionDuration = WorkflowSleepDuration;

export type WorkflowBackoff = "constant" | "linear" | "exponential";

/** What a step callback is given (W:774-778). */
export type WorkflowStepContext = {
  step: { name: string; count: number };
  attempt: number;
  config: WorkflowStepConfig;
};

/** A retry's delay, computed from the failure (W:961-993). */
export type WorkflowDelayFunction = (args: {
  ctx: WorkflowStepContext;
  error: unknown;
}) => WorkflowDelayDuration | Promise<WorkflowDelayDuration>;

/** `step.do`'s config (W:198-226): no other keys are accepted. */
export type WorkflowStepConfig = {
  retries?: {
    limit: number;
    delay: WorkflowDelayDuration | WorkflowDelayFunction;
    backoff?: WorkflowBackoff;
  };
  timeout?: WorkflowTimeoutDuration;
  sensitive?: "output";
};

/** What `run(event, step)` is given (W:613-621). */
export type WorkflowEvent<T = unknown> = {
  payload: Readonly<T>;
  timestamp: Date;
  instanceId: string;
  workflowName?: string;
};

/** An event sent to an instance, as `waitForEvent` returns it (W:1404-1411). */
export type WorkflowReceivedEvent<T = unknown> = {
  type: string;
  payload: T;
  timestamp: Date;
};

/** A step's rollback (W:250-260), registered as `step.do`'s fourth argument. */
export type WorkflowRollback = {
  rollback(args: {
    ctx: WorkflowStepContext;
    error: unknown;
    output: unknown;
    stepName: string;
  }): unknown | Promise<unknown>;
  rollbackConfig?: WorkflowStepConfig;
};

/** The steps a `run()` takes (W:325-343). */
export type WorkflowStep = {
  do<T>(name: string, callback: (ctx: WorkflowStepContext) => T | Promise<T>): Promise<T>;
  do<T>(
    name: string,
    config: WorkflowStepConfig,
    callback: (ctx: WorkflowStepContext) => T | Promise<T>,
    rollback?: WorkflowRollback,
  ): Promise<T>;
  sleep(name: string, duration: WorkflowSleepDuration): Promise<void>;
  sleepUntil(name: string, timestamp: Date | number): Promise<void>;
  waitForEvent<T = unknown>(
    name: string,
    options: { type: string; timeout?: WorkflowTimeoutDuration },
  ): Promise<WorkflowReceivedEvent<T>>;
};

/** Workflow code: a `WorkflowEntrypoint`'s `run`, or any object with one. */
export type WorkflowCode<P = unknown, R = unknown> = {
  run(event: WorkflowEvent<P>, step: WorkflowStep): Promise<R> | R;
};

/** An instance's status (workflows.d.ts `InstanceStatus`; W:80-101). */
export type InstanceStatusName =
  | "queued"
  | "running"
  | "paused"
  | "errored"
  | "terminated"
  | "complete"
  | "waiting"
  | "waitingForPause"
  | "rollingBack"
  | "unknown";

export type InstanceStatus = {
  status: InstanceStatusName;
  error?: { name: string; message: string };
  output?: unknown;
};

export type WorkflowInstanceCreateOptions<P = unknown> = {
  id?: string;
  params?: P;
  retention?: {
    successRetention?: WorkflowRetentionDuration;
    errorRetention?: WorkflowRetentionDuration;
  };
};

export type WorkflowInstanceRestartOptions = {
  from?: { name: string; count?: number; type?: "do" | "sleep" | "waitForEvent" };
};

export type WorkflowInstanceTerminateOptions = { rollback?: boolean };

/** One instance (workflows.d.ts `WorkflowInstance`). */
export type WorkflowInstance = {
  readonly id: string;
  pause(): Promise<void>;
  resume(): Promise<void>;
  terminate(options?: WorkflowInstanceTerminateOptions): Promise<void>;
  restart(options?: WorkflowInstanceRestartOptions): Promise<void>;
  status(): Promise<InstanceStatus>;
  sendEvent(event: { type: string; payload: unknown }): Promise<void>;
};

/** A Workflow binding (workflows.d.ts `Workflow`): the instances of one Workflow. */
export type Workflow<P = unknown> = {
  get(id: string): Promise<WorkflowInstance>;
  create(options?: WorkflowInstanceCreateOptions<P>): Promise<WorkflowInstance>;
};

/** The step and lifecycle events an instance logs (workflows.d.ts `WorkflowInstanceEvent`). */
export type WorkflowStepEvent =
  | { type: "step_started"; stepName: string; config?: unknown }
  | { type: "step_completed"; stepName: string; output?: unknown }
  | { type: "step_errored"; stepName: string }
  | { type: "attempt_started"; stepName: string; attempt: number }
  | { type: "attempt_completed"; stepName: string; attempt: number }
  | {
      type: "attempt_errored";
      stepName: string;
      attempt: number;
      retryDelayMs?: number;
      error: { name: string; message: string };
    }
  | { type: "sleep_started"; stepName: string; durationMs: number }
  | { type: "sleep_completed"; stepName: string }
  | { type: "wait_started"; stepName: string; eventType: string }
  | { type: "wait_completed"; stepName: string }
  | { type: "wait_timed_out"; stepName: string };
