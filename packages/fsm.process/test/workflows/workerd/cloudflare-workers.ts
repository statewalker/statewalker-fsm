// What workerd's workflows.js imports from `cloudflare:workers`, in-process (test-only): the base
// classes keep `ctx` and `env`, as workerd's do; `env` is the engine service's bindings.
export class RpcTarget {}

export class DurableObject {
  constructor(
    readonly ctx: unknown,
    readonly env: unknown,
  ) {}
}

export class WorkerEntrypoint {
  constructor(
    readonly ctx: unknown,
    readonly env: unknown,
  ) {}
}

export const env: Record<string, unknown> = {};
