// Resolves the workspace's packages to their TypeScript sources (the `source` export condition),
// as Vitest does (vitest.workspace-sources.ts), so the sweep runs without built dists. Only for
// packages outside node_modules: Node refuses to strip types there, and npm packages that also
// export `source` keep their dist (`--conditions=source` alone fails on them).
import { register } from "node:module";

register(
  `data:text/javascript,${encodeURIComponent(`
export async function resolve(specifier, context, next) {
  const resolved = await next(specifier, context).catch(() => undefined);
  if (resolved && resolved.url.includes("/node_modules/")) return resolved;
  if (/^[./]|^node:|^file:|^data:/.test(specifier)) return resolved ?? next(specifier, context);
  return next(specifier, { ...context, conditions: [...context.conditions, "source"] });
}`)}`,
);
