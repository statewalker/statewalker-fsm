// fsm.statewalker.com's look: the kit's shadcn/ui base design with a teal theme of its own
// (theme.css), a state-machine mark beside the title, and the styles the live charts need on
// this site (fsm.css). It reads no content.
import type { StarlightPlugin } from "@astrojs/starlight/types";
import { baseDesign } from "@statewalker/site-astro";
import { withFocusableCode } from "./code-tabindex.ts";

const here = (path: string) => new URL(path, import.meta.url).pathname;

export default function fsmDesign(): StarlightPlugin {
  const base = baseDesign({ tokens: here("./theme.css") });
  return {
    name: "fsm-design",
    hooks: {
      "config:setup"(options) {
        // The base design's update and this design's go to Starlight as one, since each
        // update replaces the lists it names (customCss, components).
        const { updateConfig } = options;
        let update: Parameters<typeof updateConfig>[0] = {};
        base.hooks["config:setup"]?.({
          ...options,
          updateConfig: (u) => (update = { ...update, ...u }),
        });
        updateConfig({
          ...update,
          customCss: [...(update.customCss ?? options.config.customCss ?? []), here("./fsm.css")],
          components: {
            ...update.components,
            SiteTitle: here("./components/SiteTitle.astro"),
          },
          expressiveCode: withFocusableCode(update.expressiveCode ?? options.config.expressiveCode),
        });
      },
    },
  };
}
