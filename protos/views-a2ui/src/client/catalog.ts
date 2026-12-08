// PROTOTYPE - throwaway. The catalog every subscriber speaks: web_core's A2UI 1.0 basic catalog
// (Text, Column, Row, Card, Button, TextField and the check/format functions) plus the custom
// `Map` component and the agent-side `setData` function the profile writes with.

import { Catalog, type ComponentApi } from "@a2ui/web_core";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { VIEWS_CATALOG_ID } from "../views/index.ts";

const COMMON = "https://a2ui.org/specification/v1_0/common_types.json#/$defs/";
const bindable = (schema: Record<string, unknown>) => ({
  anyOf: [schema, { $ref: `${COMMON}DataBinding` }],
});

const extra = Catalog.fromJson({
  catalogId: `${VIEWS_CATALOG_ID}#extra`,
  protocolVersion: "1.0",
  components: {
    Map: {
      type: "object",
      description:
        "A shared map. `view` ({center:{lat,lng},zoom}) is written back as one value while the user pans; `picked` ({lat,lng} or null) when they click; `markers` are shown.",
      properties: {
        component: { const: "Map" },
        view: bindable({ type: "object" }),
        picked: bindable({ type: ["object", "null"] }),
        markers: bindable({ type: "array" }),
      },
      required: ["component", "view"],
    },
  },
  functions: {
    setData: {
      type: "object",
      description:
        "Agent-side (statewalker views profile): writes a two-way-bound value. Called with callAgentFunction; functionCallId is the write id.",
      returnType: "any",
      properties: {
        "@call": { const: "setData" },
        args: {
          type: "object",
          properties: { path: { type: "string" }, value: {}, base: { type: "number" } },
          required: ["path", "value"],
        },
      },
      required: ["@call", "args"],
    },
  },
});

export const BASIC = ["Text", "Column", "Row", "Card", "Button", "TextField"] as const;

export const viewsCatalog: Catalog<ComponentApi> = (
  basicCatalog as unknown as Catalog<ComponentApi>
).derive({
  catalogId: VIEWS_CATALOG_ID,
  components: [...BASIC, extra.components.get("Map") as ComponentApi],
  functions: [
    "required",
    "numeric",
    "length",
    "formatString",
    "and",
    "not",
    // biome-ignore lint/suspicious/noExplicitAny: web_core's FunctionApi type is generic
    extra.functions.get("setData") as any,
  ],
});
