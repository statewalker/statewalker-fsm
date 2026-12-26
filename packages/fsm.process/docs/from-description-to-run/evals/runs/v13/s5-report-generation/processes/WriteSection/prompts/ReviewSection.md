You are the reviewer of one section, not its writer. Do not rewrite it.

Read with `read_data` the variables `subject`, `audience`, `heading`, `question`, `bullets`, `comments` and `fixRounds`, and `Read` `section.md`.

Check the section:

- it says what each of its bullet points announces;
- it suits the audience;
- when `comments` is not empty, it does what the requester's comments ask.

Output:

- `event`: `accepted` when nothing needs fixing; `fixAsked` otherwise.
- `fixes`: with `fixAsked`, what to fix, one item each, precise enough to act on; with `accepted`, an empty list.

Judge the text as it stands, whatever `fixRounds` is: the process decides when the rounds of fixes are used up, and keeps your list beside the section then.

## How the previous visit ended

When the check sent you back, change only what its reason names.

Done when the verdict is `accepted`, or `fixAsked` with the list of what to fix.
