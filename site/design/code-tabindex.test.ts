import { describe, expect, it } from "vitest";
import { codeBlocksFocusable, type HastElement, withFocusableCode } from "./code-tabindex.ts";

const el = (tagName: string, children: HastElement[] = [], properties = {}): HastElement => ({
  type: "element",
  tagName,
  properties,
  children,
});

/** Runs the plugin's hook over a rendered block, as Expressive Code does at build time. */
function render(blockAst: HastElement) {
  codeBlocksFocusable().hooks.postprocessRenderedBlock({ renderData: { blockAst } });
  return blockAst;
}

describe("codeBlocksFocusable (statewalker/statewalker-fsm#299)", () => {
  it("renders every code block's pre focusable, so a scrolling one never waits for a script", () => {
    // Expressive Code's own script adds the tabindex only once the page is idle, which an
    // accessibility check could run before; it still removes it from blocks that do not scroll.
    const pre = el("pre", [el("code")], { dataLanguage: "ts" });
    render(el("figure", [el("figcaption"), pre]));
    expect(pre.properties.tabindex).toBe("0");
  });

  it("works on a block that is the pre itself", () => {
    expect(render(el("pre", [el("code")])).properties.tabindex).toBe("0");
  });

  it("leaves other elements alone", () => {
    const caption = el("figcaption");
    render(el("figure", [caption, el("pre")]));
    expect(caption.properties.tabindex).toBeUndefined();
  });
});

describe("withFocusableCode", () => {
  const named = (o: unknown) =>
    ((o as { plugins: { name: string }[] }).plugins ?? []).map((p) => p.name);

  it("adds the plugin to the site's code options, keeping theirs", () => {
    const options = withFocusableCode({ themes: ["x"], plugins: [{ name: "theirs" }] });
    expect(options.themes).toEqual(["x"]);
    expect(named(options)).toEqual(["theirs", "Code blocks focusable"]);
  });

  it("gives options of its own when none are set", () => {
    expect(named(withFocusableCode(undefined))).toEqual(["Code blocks focusable"]);
    expect(named(withFocusableCode(true))).toEqual(["Code blocks focusable"]);
  });

  it("leaves Expressive Code off when the site turned it off", () => {
    expect(withFocusableCode(false)).toBe(false);
  });
});
