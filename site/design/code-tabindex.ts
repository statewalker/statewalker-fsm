// An Expressive Code plugin: every code block's `pre` is rendered with `tabindex="0"`, so a block
// that scrolls sideways can be scrolled from the keyboard as soon as the page is there
// (statewalker/statewalker-fsm#299). Expressive Code makes such a block focusable only from a
// script that waits 250 ms and then for the browser to be idle; an accessibility check (axe's
// `scrollable-region-focusable`) that ran before that failed the page. The same script still
// removes the tabindex from blocks that turn out not to scroll. Plain HAST, no dependencies.

/** The part of a HAST element this plugin reads and writes. */
export interface HastElement {
  type: "element";
  tagName: string;
  properties: Record<string, unknown>;
  children: unknown[];
}

const isElement = (node: unknown): node is HastElement =>
  (node as HastElement | null)?.type === "element";

function focusPres(node: HastElement) {
  if (node.tagName === "pre") node.properties.tabindex = "0";
  for (const child of node.children) if (isElement(child)) focusPres(child);
}

/** The plugin, for Starlight's `expressiveCode.plugins`. */
export function codeBlocksFocusable() {
  return {
    name: "Code blocks focusable",
    hooks: {
      postprocessRenderedBlock({ renderData }: { renderData: { blockAst: HastElement } }) {
        focusPres(renderData.blockAst);
      },
    },
  };
}

/**
 * Starlight's `expressiveCode` option with the plugin added: `false` (no Expressive Code) stays
 * so, `true` or nothing becomes options of the plugin alone, and the plugins given are kept.
 */
export function withFocusableCode<T>(options: T): T {
  if (options === false) return options;
  const given = (typeof options === "object" && options) || {};
  const plugins = (given as { plugins?: unknown[] }).plugins ?? [];
  return { ...given, plugins: [...plugins, codeBlocksFocusable()] } as T;
}
