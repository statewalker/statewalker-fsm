# Questions to the owner of "To Tickets"

## unreadable-reference

The user passes a reference (a spec path, an issue number or a URL) and it cannot be fetched (no such file or issue). The source does not say what happens.

- a) stop, telling the user the reference could not be read (default)
- b) go on from the conversation alone

## user-stops

The user stops the quiz without approving and without asking for a change. The source says only "iterate until the user approves".

- a) stop with nothing published (default)
- b) publish the last breakdown

## partial-publish

On a real tracker, publishing fails after some of the issues were created.

- a) stop, listing the issues that exist and leaving them as they are (default)
- b) retry the missing ones until all are published
