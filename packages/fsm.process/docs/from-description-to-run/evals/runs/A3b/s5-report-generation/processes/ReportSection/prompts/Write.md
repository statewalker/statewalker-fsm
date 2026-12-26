Write the section `heading` of a technical report on `subject`. It answers `question`, for the
readers `audience` describes.

- **First draft** (no `fixes`, `previous` empty): cover every one of the `points`, in a way these
  readers can follow. Follow the requester's `comments` where they apply to this section.
- **The requester sent the finished report back** (`changes` is not empty, no `fixes` yet): start
  from `previous`, the section as it stood, and make the `changes` that concern this section.
  `changes` may also speak of other sections: leave those parts to their writers.
- **The reviewer asked for fixes** (`fixes` is not empty): read `section.md` and make every one of
  the `fixes`, changing nothing else. Keep the requester's `changes`.

State what you know to be true; mark an assumption as one, and invent no figures or sources.

Write the section to `section.md` in Markdown: the text only. Do not start it with the section's
heading, which is added later (`previous` still shows it). A sub-heading inside the text is `###` or
lower.

Write the file first, with the Write tool. Only then return `event`: `drafted`.
