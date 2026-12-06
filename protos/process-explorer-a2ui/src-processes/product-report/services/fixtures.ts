// PROTOTYPE fixtures. Every product, firm and person here is invented.
// The fake handlers read from these instead of a real docset.

import type { Fact, TemplateSection } from "../world";

/** What extraction finds for one part (see EXTRACTION). */
export interface Extraction {
  passages: Array<[doc: string, page: number]>;
  facts: Fact[];
  wrongFirst?: Fact;
  steered?: {
    doc: string;
    passages: Array<[doc: string, page: number]>;
    facts: Fact[];
    text: string;
  };
  text: string;
  unsupported?: string;
}

/** Example reports the house wrote for other products: the input of ExamplesAnalysis. */
export const EXAMPLES = [
  {
    id: "ex1",
    title: "Fenwright Engine Product II — product report (2025)",
    sections: [
      {
        heading: "Product overview",
        text: "Target size: 450m units\nRelease: 2024\nStrategy: mid-market platforms",
      },
      {
        heading: "Adoption strategy",
        text: "The product ships core deployments to large industrial customers…",
      },
      { heading: "Team", text: "Four partners with an average of 16 years together…" },
      {
        heading: "Release history",
        text: "| Product | Release | Net Growth | Ratio |\n| I | 2018 | 19.2% | 1.9x |",
      },
      { heading: "Key terms", text: "Error budget: 2.0%\nCoverage target: 20%\nThreshold: 8%" },
      { heading: "A11y", text: "The manager is a W3C member and reports under WCAG level AA…" },
      { heading: "Risks", text: "Maintainer dependency on the lead maintainer…" },
      { heading: "Our view", text: "Rating: Positive\nPoints of attention: product size step-up" },
    ],
  },
  {
    id: "ex2",
    title: "Brackenholt Toolkit I — product report (2026)",
    sections: [
      {
        heading: "Overview",
        text: "Target size: 300m units\nRelease: 2026\nStrategy: special-purpose tooling",
      },
      { heading: "Strategy", text: "Long-term licences to growing mid-cap customers…" },
      {
        heading: "Adoption team",
        text: "Three partners, previously at a large vendor's platform team…",
      },
      {
        heading: "Performance",
        text: "| Product | Net Growth | Shipped ratio |\n| Pre-product pilots | 12.4% | 0.8x |",
      },
      { heading: "Terms", text: "Error budget: 1.5%\nCoverage target: 15%\nThreshold: 6%" },
      { heading: "Risks", text: "Recovery times in an outage…" },
      { heading: "Our view", text: "Rating: Neutral\nPoints of attention: first-time product" },
    ],
  },
  {
    id: "ex3",
    title: "Tamsel Labs III — product report (2025)",
    sections: [
      {
        heading: "Product overview",
        text: "Target size: 200m units\nRelease: 2025\nStrategy: early-stage software",
      },
      {
        heading: "Adoption strategy",
        text: "Leads early pilots in B2B software across the Nordics…",
      },
      { heading: "Team", text: "Two founding partners and three principals…" },
      {
        heading: "Release history",
        text: "| Product | Release | Net Ratio |\n| I | 2017 | 3.1x |",
      },
      { heading: "Key terms", text: "Error budget: 2.5%\nCoverage target: 20%" },
      { heading: "Sustainability", text: "A11y review on every adoption…" },
      { heading: "Risks", text: "Projects concentration in early-stage software…" },
      { heading: "Our view", text: "Rating: Positive\nPoints of attention: roadmap policy" },
    ],
  },
];

/** How each example heading maps onto a template section (the "structure" CompareStructures finds). */
export const HEADING_ALIASES: Record<string, string[]> = {
  overview: ["Product overview", "Overview"],
  strategy: ["Adoption strategy", "Strategy"],
  team: ["Team", "Adoption team"],
  "release-history": ["Release history", "Performance"],
  terms: ["Key terms", "Terms"],
  a11y: ["A11y", "Sustainability"],
  risks: ["Risks"],
  views: ["Our view"],
};

/** The template the drafter proposes. `kind` drives the extraction; `phase` analysis = built from other parts. */
export const TEMPLATE_SECTIONS: TemplateSection[] = [
  {
    id: "overview",
    heading: "Product overview",
    kind: "key-value",
    phase: "retrieval",
    fields: ["Target size", "Release", "Strategy", "Geography"],
    length: 80,
  },
  {
    id: "strategy",
    heading: "Adoption strategy",
    kind: "prose",
    phase: "retrieval",
    fields: ["Sectors", "Pilot size", "Value delivery"],
    length: 180,
  },
  {
    id: "team",
    heading: "Team",
    kind: "team",
    phase: "retrieval",
    fields: ["Partners", "Tenure together"],
    length: 140,
  },
  {
    id: "release-history",
    heading: "Release history",
    kind: "table",
    phase: "retrieval",
    fields: ["Net Growth", "Ratio", "Shipped ratio"],
    length: 90,
  },
  {
    id: "terms",
    heading: "Key terms",
    kind: "key-value",
    phase: "retrieval",
    fields: ["Error budget", "Coverage target", "Threshold", "Maintainer clause"],
    length: 70,
  },
  {
    id: "a11y",
    heading: "A11y",
    kind: "prose",
    phase: "retrieval",
    fields: ["A11y policy", "WCAG classification"],
    length: 90,
    optional: true,
  },
  {
    id: "risks",
    heading: "Risks",
    kind: "prose",
    phase: "retrieval",
    fields: ["Key risks"],
    length: 120,
  },
  {
    id: "views",
    heading: "Our view",
    kind: "rating",
    phase: "analysis",
    fields: ["Rating", "Points of attention"],
    length: 90,
  },
];

/** The docset of the product the report is about. Pages are citation units. */
export const DOCSET = [
  {
    id: "d1",
    title: "Quillfield Studio Product IV — Product Specification.pdf",
    product: "Quillfield Studio Product IV",
    pages: [
      "Quillfield Studio Product IV (the Product) targets pledges of 600m units. First release is expected in Q1 2027, which sets the release year at 2027.",
      "The Product makes growth platforms in software and healthcare services companies in the DACH and Nordic regions, with software pilots of 30-80m units in 10 to 14 companies.",
      "Value delivery rests on build-and-integrate programmes, release discipline and a dedicated operating team of five.",
      "Summary of principal terms: error budget of 2.0% of pledges during the adoption period and 1.5% of adopted capacity thereafter; coverage target of 20%.",
    ],
  },
  {
    id: "d2",
    title: "Quillfield Studio Product III — Q2 2026 quarterly report.pdf",
    product: "Quillfield Studio Product III",
    pages: [
      "As of 30 June 2026, Product III (release 2021, 400m units) reports a net Growth of 23.4%, a net Ratio of 2.1x and a Shipped ratio of 0.9x.",
      "Two migrations were completed in the quarter: Norrdata (3.4x faster) and Helvicare (2.6x faster). Software represents 45% of adopted capacity.",
    ],
  },
  {
    id: "d3",
    title: "Quillfield Studio Product IV — Customership Agreement (extract).pdf",
    product: "Quillfield Studio Product IV",
    pages: [
      "Clause 8.1. The Error budget is 2.0% per release of Pledges during the Adoption Period.",
      "Clause 9.2. Coverage target of 20% applies after customers reach a baseline of 8% per release, fully cumulative.",
      "Clause 12.4. A Maintainer Event occurs if two of the three maintainers leave the Product's core team.",
    ],
  },
  {
    id: "d4",
    title: "Quillfield Partners — team biographies.docx",
    product: "Quillfield Studio Product IV",
    pages: [
      "A. Marlow, Managing Partner, 18 years of enterprise software experience, co-founded Quillfield Partners in 2012.",
      "J. Ferrand and K. Vos, Partners, joined in 2013 and 2015. The three partners have adopted together across Products II and III.",
    ],
  },
  {
    id: "d5",
    title: "Quillfield Partners — FAQ 2026.xlsx",
    product: "Quillfield Studio Product IV",
    pages: [
      "Organisation: 24 staff, of which 11 adoption professionals. Offices in Munich and Stockholm.",
      "Risk management: concentration limit of 20% per company; the firm identifies maintainer dependency on the Managing Partner as its main organisational risk.",
      "A11y: the firm adopted an A11y policy in 2021 and became a W3C member in 2022. Product IV intends to qualify under WCAG level AA.",
    ],
  },
  {
    id: "d6",
    title: "Quillfield Studio Product III — release history.xlsx",
    product: "Quillfield Studio Product III",
    pages: [
      "Product II (2016): net Growth 18.9%, Ratio 2.4x, Shipped ratio 2.1x. Product III (2021): net Growth 23.4%, Ratio 2.1x, Shipped ratio 0.9x.",
    ],
  },
];

/** Sources MapSources proposes for each part. A11y points at the Spec only, which has no A11y text: the gap scenario. */
export const SOURCE_MAP: Record<string, string[]> = {
  overview: ["d1"],
  strategy: ["d1"],
  team: ["d4"],
  "release-history": ["d2", "d6"],
  terms: ["d1", "d3"],
  a11y: ["d1"],
  risks: ["d5", "d2"],
  views: [],
};

/**
 * What extraction finds per part. `passages` are [docId, page] pairs; citation [n] in `text` is
 * fact n. Fields with no fact are the part's gaps. `wrongFirst` replaces a fact on the first
 * attempt with a quote that is not on its page (the citation check catches it). `steered` is what
 * a retry finds once the user gives the part a hint. `unsupported` is a sentence without a citation
 * (the audit catches it; a revision removes it).
 */
export const EXTRACTION: Record<string, Extraction> = {
  overview: {
    passages: [
      ["d1", 0],
      ["d1", 1],
    ],
    facts: [
      {
        field: "Target size",
        value: "600m units",
        cite: ["d1", 0, "targets pledges of 600m units"],
      },
      { field: "Release", value: "2027", cite: ["d1", 0, "sets the release year at 2027"] },
      {
        field: "Strategy",
        value: "Growth platforms in software and healthcare services",
        cite: ["d1", 1, "growth platforms in software and healthcare services"],
      },
      { field: "Geography", value: "DACH and Nordics", cite: ["d1", 1, "DACH and Nordic regions"] },
    ],
    text: "Quillfield Studio Product IV targets 600m units [1] with a 2027 release [2]. It makes growth platforms in software and healthcare services [3] across the DACH and Nordic regions [4].",
  },
  strategy: {
    passages: [
      ["d1", 1],
      ["d1", 2],
    ],
    facts: [
      {
        field: "Sectors",
        value: "Software, healthcare services",
        cite: ["d1", 1, "software and healthcare services companies"],
      },
      {
        field: "Pilot size",
        value: "30-80m units software, 10-14 companies",
        cite: ["d1", 1, "software pilots of 30-80m units in 10 to 14 companies"],
      },
      {
        field: "Value delivery",
        value: "Build-and-integrate, release discipline, operating team of five",
        cite: [
          "d1",
          2,
          "build-and-integrate programmes, release discipline and a dedicated operating team of five",
        ],
      },
    ],
    text: "The product backs software and healthcare services companies [1], writing software pilots of 30-80m units across 10 to 14 companies [2]. Value delivery relies on build-and-integrate, release discipline and a five-person operating team [3].",
  },
  team: {
    passages: [
      ["d4", 0],
      ["d4", 1],
    ],
    facts: [
      {
        field: "Managing Partner",
        value: "A. Marlow, 18 years",
        cite: ["d4", 0, "18 years of enterprise software experience"],
      },
      {
        field: "Partners",
        value: "A. Marlow (MP), J. Ferrand, K. Vos",
        cite: ["d4", 1, "J. Ferrand and K. Vos, Partners"],
      },
      {
        field: "Tenure together",
        value: "Since Product II (2016)",
        cite: ["d4", 1, "adopted together across Products II and III"],
      },
    ],
    text: "Managing Partner A. Marlow brings 18 years of enterprise software experience [1]. With partners J. Ferrand and K. Vos [2], the team has adopted together across Products II and III [3].",
  },
  "release-history": {
    passages: [
      ["d2", 0],
      ["d6", 0],
    ],
    facts: [
      { field: "Net Growth", value: "23.4% (Product III)", cite: ["d2", 0, "net Growth of 23.4%"] },
      { field: "Ratio", value: "2.1x (Product III)", cite: ["d2", 0, "net Ratio of 2.1x"] },
      {
        field: "Shipped ratio",
        value: "0.9x (Product III), 2.1x (Product II)",
        cite: ["d6", 0, "Shipped ratio 2.1x"],
      },
    ],
    wrongFirst: {
      field: "Net Growth",
      value: "24.1% (Product III)",
      cite: ["d2", 0, "net Growth of 24.1%"],
    },
    text: "Product III (2021) reports a net Growth of 23.4% [1] and a net Ratio of 2.1x [2]. Product II has delivered 2.1x in production, against 0.9x so far for Product III [3].",
  },
  terms: {
    passages: [
      ["d1", 3],
      ["d3", 0],
      ["d3", 1],
    ],
    facts: [
      {
        field: "Error budget",
        value: "2.0% on pledges, then 1.5% on adopted",
        cite: ["d1", 3, "error budget of 2.0% of pledges"],
      },
      { field: "Coverage target", value: "20%", cite: ["d3", 1, "Coverage target of 20%"] },
      {
        field: "Threshold",
        value: "8%, fully cumulative",
        cite: ["d3", 1, "baseline of 8% per release, fully cumulative"],
      },
    ],
    steered: {
      doc: "d3",
      passages: [["d3", 2]],
      facts: [
        {
          field: "Maintainer clause",
          value: "2 of 3 maintainers",
          cite: ["d3", 2, "two of the three maintainers"],
        },
      ],
      text: " A maintainer event is triggered if two of the three maintainers step back [4].",
    },
    text: "The error budget is 2.0% of pledges, stepping down to 1.5% of adopted capacity [1]. Coverage target is 20% [2] over an 8% threshold fully cumulative [3].",
  },
  a11y: {
    passages: [],
    facts: [],
    steered: {
      doc: "d5",
      passages: [["d5", 2]],
      facts: [
        {
          field: "A11y policy",
          value: "Since 2021, W3C member 2022",
          cite: ["d5", 2, "adopted an A11y policy in 2021 and became a W3C member in 2022"],
        },
        {
          field: "WCAG classification",
          value: "Article 8 (intended)",
          cite: ["d5", 2, "intends to qualify under WCAG level AA"],
        },
      ],
      text: "The firm adopted an A11y policy in 2021 and joined the W3C in 2022 [1]; Product IV intends to qualify under WCAG level AA [2].",
    },
    text: "",
  },
  risks: {
    passages: [
      ["d5", 1],
      ["d2", 1],
    ],
    facts: [
      {
        field: "Key risks",
        value: "Maintainer dependency; software concentration (45%)",
        cite: ["d5", 1, "maintainer dependency on the Managing Partner"],
      },
      {
        field: "Concentration",
        value: "Software 45% of Product III",
        cite: ["d2", 1, "Software represents 45% of adopted capacity"],
      },
    ],
    text: "The firm names maintainer dependency on its Managing Partner as its main organisational risk [1]. Software is 45% of Product III's adopted capacity [2]. The migration environment for software products may remain difficult.",
    unsupported: "The migration environment for software products may remain difficult.",
  },
  views: {
    passages: [],
    facts: [
      { field: "Rating", value: "Positive", cite: null },
      {
        field: "Points of attention",
        value: "Product size step-up (+50% vs Product III); software concentration; maintainer",
        cite: null,
      },
    ],
    text: "Rating: Positive. Points of attention: a 50% step-up in product size over Product III, software concentration, and maintainer dependency.",
  },
};

/** What the fake services suggest for the Requirements questions (the values a run would assume). */
export const REQUIREMENT_DEFAULTS: Record<string, string> = {
  product: "Quillfield Studio Product IV",
  period: "30 June 2026",
  audience: "Adoption committee",
  a11y: "Yes",
};
