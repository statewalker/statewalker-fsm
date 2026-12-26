Read the variables `question`, `heading`, `bullets`, `subject` and `audience` with `read_data`; when given, also `changeRequest` and `previous`.

Write `section.md` (read it first if it exists: `Write` refuses to replace a file it has not read): the section of the report on `subject` that answers `question`, saying what each of its `bullets` promises, in words for `audience`. Text only: no heading lines (the report puts it under `## <heading>`). State only what you know of the subject; mark anything else as an assumption.

- When the reviewer listed what to fix (the previous visit's end), revise your last `section.md` to fix each item and keep the rest.
- When `changeRequest` is given, the requester asked for changes to this section of the finished report: start from `previous` (the section as they saw it) and change it as they ask.
