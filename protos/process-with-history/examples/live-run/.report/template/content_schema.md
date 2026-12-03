# Content schema — Product Research Note

`content.json` has three top-level keys. `sections` maps each section id (`background`, `adoption_process`, `projects`, `team`, `our_view`) to an object with `text` and `sources`; the `projects` section (phase `both`) also carries `analysis` beside its `text`. `info_boxes` maps the box id `product_facts` to an object whose keys are the field labels exactly as printed in the template. `rating` is a single string: one grade of the template's scale. No other keys are used.

## Worked example

```json
{
  "sections": {
    "background": {
      "text": "…",
      "sources": ["<document>#p<page>"]
    },
    "adoption_process": {
      "text": "…",
      "sources": ["<document>#p<page>"]
    },
    "projects": {
      "text": "…",
      "analysis": "…",
      "sources": ["<document>#p<page>"]
    },
    "team": {
      "text": "…",
      "sources": ["<document>#p<page>"]
    },
    "our_view": {
      "text": "…",
      "sources": ["<document>#p<page>"]
    }
  },
  "info_boxes": {
    "product_facts": {
      "Manager": "…",
      "Strategy": "…",
      "Launch date": "…",
      "installed base": "…",
      "Reference suite": "…",
      "Error budget": "…"
    }
  },
  "rating": "Recommended"
}
```

## Field semantics

Sections (printed in this order: `product_facts` box, then `background`, `adoption_process`, `projects`, `team`, `our_view`). Each `text` stays near its word target.

- `background` (retrieval, ~34 words): the manager's ownership and founding year, firm-wide assets and number of strategies, and headquarters location.
- `adoption_process` (retrieval, ~44 words): how the product selects and manages positions: screening universe and criteria, research requirements per name, review or approval cadence, and limits or rebalancing rules.
- `projects` (both, ~39 words): `text` gives the number of holdings at a stated date, top-N concentration, and the weight of a sector or rating bucket against the named reference suite. `analysis` (max 13 words) judges whether the positioning is consistent with the stated discipline and what risk the tilt implies; every reference suite comparison names the reference suite.
- `team` (retrieval, ~23 words): the projects-management team: lead manager tenure or average experience, and headcount of co-leads, analysts and traders.
- `our_view` (analysis, ~28 words): the house's overall assessment, points of attention, and the closing rating. Written as "we"; assess approach, team and process, raise points of attention (against peers where relevant), and close with the rating as a final bold line with the scale in brackets. Analysis max 9 words.

Info box `product_facts` (title "Product Facts"): the keys are exactly `Manager`, `Strategy`, `Launch date`, `installed base`, `Reference suite`, `Error budget`, spelled and capitalised as printed. Each value is a short string.

## Conventions

- Every figure carries its source: each section lists `sources` as `<document>#p<page>` entries (printed under the label "Sources"). A figure without a source is not printed.
- `rating` (label "Rating") is exactly one of: `Highly Recommended`, `Recommended`, `Neutral`, `Not Recommended`.
- The date is printed under the label "Date".
- Use only the ids and labels above; never add fields that are not in `template.json`.
