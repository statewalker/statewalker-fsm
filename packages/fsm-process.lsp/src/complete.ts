// Completion of state, event and process names in a process chart (`process.fsm.json`).
import { ENGINE_EVENT_DESCRIPTIONS, type LibraryFiles } from "@statewalker/fsm-process.core";
import { getLocation, type Node } from "jsonc-parser";
import { type CompletionItem, CompletionItemKind } from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";
import { CHART_FILE, childrenOf, keyOf, MANIFEST_FILE, propertyOf, treeOf } from "./chart-tree.ts";

type Name = { name: string; kind: CompletionItemKind; detail?: string };

/** A state's declared events, with their descriptions. */
function eventsOf(state: Node | undefined): Name[] {
  const events = propertyOf(state, "events");
  return (events?.children ?? []).flatMap((p) => {
    const [key, value] = p.children ?? [];
    if (key?.type !== "string") return [];
    const detail =
      value?.type === "string"
        ? (value.value as string)
        : value?.type === "object"
          ? (propertyOf(value, "description")?.value as string | undefined)
          : undefined;
    return [{ name: key.value as string, kind: CompletionItemKind.Event, detail }];
  });
}

/** The state objects from the root down to the one whose property path is `path`. */
function stateChain(root: Node, path: (string | number)[]): Node[] {
  const chain = [root];
  // A state's children are at ["states", <i>] relative to it.
  for (let i = 0; i + 1 < path.length; i++) {
    if (path[i] !== "states" || typeof path[i + 1] !== "number") break;
    const child = childrenOf(chain[chain.length - 1])[path[i + 1] as number];
    if (!child) break;
    chain.push(child);
    i++;
  }
  return chain;
}

/** The library's process names: the folders that hold a manifest or a chart. */
const processesOf = (files: LibraryFiles): Name[] =>
  [
    ...new Set(
      Object.keys(files)
        .filter((f) => f.endsWith(`/${MANIFEST_FILE}`) || f.endsWith(`/${CHART_FILE}`))
        .map((f) => f.slice(0, f.indexOf("/"))),
    ),
  ]
    .filter((name) => name && !name.includes("/"))
    .sort()
    .map((name) => ({ name, kind: CompletionItemKind.Module }));

/** The names that fit where `path` (a property path in the chart) points; undefined elsewhere. */
function namesAt(files: LibraryFiles, root: Node, path: (string | number)[]): Name[] | undefined {
  const n = path.length;
  // A transition: [..., "transitions", <i>, <0 | 1 | 2>].
  if (n >= 3 && path[n - 3] === "transitions" && typeof path[n - 2] === "number") {
    const chain = stateChain(root, path.slice(0, n - 3));
    const owner = chain[chain.length - 1];
    const children = childrenOf(owner);
    const states = children.flatMap((c) => {
      const key = keyOf(c);
      return key ? [{ name: key, kind: CompletionItemKind.EnumMember }] : [];
    });
    const slot = path[n - 1];
    if (slot === 0 || slot === 2) return states;
    if (slot === 1) {
      const transition = propertyOf(owner, "transitions")?.children?.[path[n - 2] as number];
      const source = transition?.children?.[0]?.value;
      const sources =
        typeof source === "string" && children.some((c) => keyOf(c) === source)
          ? children.filter((c) => keyOf(c) === source)
          : children;
      const engine = Object.entries(ENGINE_EVENT_DESCRIPTIONS).map(([name, detail]) => ({
        name,
        kind: CompletionItemKind.Event,
        detail,
      }));
      const seen = new Set<string>();
      return [...sources.flatMap(eventsOf), ...chain.reverse().flatMap(eventsOf), ...engine].filter(
        (e) => !seen.has(e.name) && seen.add(e.name),
      );
    }
    return undefined;
  }
  // A spawn: [..., "spawns", <i>, "process"].
  if (n >= 3 && path[n - 3] === "spawns" && path[n - 1] === "process") return processesOf(files);
  return undefined;
}

/**
 * The completions at `offset` of library file `file`: state names in a transition's source and
 * target, event names (the source state's, its ancestors' and the engine's) in its event, and the
 * library's processes in a spawn's `process`. Empty anywhere else.
 */
export function completionsAt(files: LibraryFiles, file: string, offset: number): CompletionItem[] {
  if (!file.endsWith(`/${CHART_FILE}`)) return [];
  const text = files[file] ?? "";
  const root = treeOf(text);
  if (root?.type !== "object") return [];
  const location = getLocation(text, offset);
  if (location.isAtPropertyKey) return [];
  const names = namesAt(files, root, location.path);
  if (!names?.length) return [];

  const doc = TextDocument.create(file, "json", 0, text);
  const current = location.previousNode;
  const end = current ? current.offset + current.length : -1;
  const inString = current?.type === "string" && offset > current.offset && offset < end;
  // A string the client did not close (no auto-closing quotes): the cursor is at its end.
  const unterminated =
    current?.type === "string" && offset === end && (current.length === 1 || text[end - 1] !== '"');
  const range =
    current && (inString || unterminated)
      ? {
          start: doc.positionAt(current.offset + 1),
          end: doc.positionAt(inString ? end - 1 : end),
        }
      : { start: doc.positionAt(offset), end: doc.positionAt(offset) };
  const textOf = (name: string) =>
    inString ? name : unterminated ? `${name}"` : JSON.stringify(name);
  return names.map(({ name, kind, detail }) => ({
    label: name,
    kind,
    ...(detail ? { detail } : {}),
    textEdit: { range, newText: textOf(name) },
  }));
}
