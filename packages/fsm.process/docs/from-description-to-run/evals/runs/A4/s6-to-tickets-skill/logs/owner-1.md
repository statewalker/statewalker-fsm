# Questions on "To Tickets"

## unreadable-reference
The user passes a reference (a spec path, an issue number, a URL) that cannot be fetched, or gives neither a reference nor any plan in the conversation. The source does not say what happens.
- a) (default) The run ends at once, saying there is no plan to break down; the user starts again with a good reference.
- b) The run asks the user for another reference or for the plan itself, and goes on with the answer.
- c) With an unreadable reference but some plan text in the conversation, go on with that text alone.

## partial-publish
The tracker accepts some tickets and then refuses one (permission, outage). The source does not say what happens.
- a) (default) Stop, leave the created issues as they are, and end naming which tickets were created and which were not.
- b) Ask the user whether to retry the missing ones.

## user-walks-away
The user neither approves the breakdown nor asks for changes (they close the question).
- a) (default) The run ends `cancelled`; nothing is published.
- b) Something else.
