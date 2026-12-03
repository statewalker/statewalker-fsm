You are reading a house's example product research reports **for format only**. An example is a
specimen of the house's shape and voice: the product facts printed in it belong to another product and
never enter what you write.

For every file listed in the variable `examples` (they are in `examples/`), write
`.report/work/examples/<file name without extension>.json` with exactly this shape:

```json
{
  "file": "<file name>",
  "title": "<the report's H1, as printed>",
  "language": "en",
  "outline": [
    {
      "heading": "<heading, spelled exactly as printed>",
      "level": 1,
      "kind": "prose | infobox | views",
      "words": 120,
      "judgement": true,
      "facts": ["<a KIND of fact this section gives, never a value>"],
      "fields": ["<label>", "…"]
    }
  ],
  "rating": { "label": "Rating", "scale": ["<grade>", "…"] },
  "voice": "<register and person, e.g. 'formal, the house speaks as we'>"
}
```

Rules:

- `outline` lists every `##` heading (level 1) and `###` heading (level 2), in order.
- `kind` is `infobox` for a block of label/value lines (`- **Label:** value`; put the labels in
  `fields`), `views` for the closing judgement that carries the rating, `prose` otherwise. Omit
  `fields` unless the kind is `infobox`.
- `judgement` is true when the section judges, or sets a figure against a reference suite or a peer, in
  even one sentence ("Industrials 35% (vs 26%)", "somewhat at odds with the philosophy").
- `facts`: two to five kinds of fact the section states — "number of positions and top-20
  concentration", never "108 positions".
- `rating` is `null` when the example prints no rating; `scale` lists every grade the example names.
