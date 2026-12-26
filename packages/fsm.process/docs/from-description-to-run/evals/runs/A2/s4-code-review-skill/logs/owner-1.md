# Questions to the process owner

## tracker-missing

The source says: "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." It does not say whether the review then stops. The tracker is used by one of the four places the spec is looked for (issue references in the commit messages).

When no issue tracker was provided, what happens?

- (a) The review stops there: the user is told to run the setup, and starts the review again afterwards.
- (b) The review goes on without issue references (a spec path, a spec file or the user can still give the spec), and the user is told to run the setup in the question about the spec and in the report.

Default: (a)

## spec-answer-unusable

When nothing is found, the user is asked where the spec is. The user names a place, and nothing can be read there.

- (a) Ask again, saying what was not found, until a place works or the user says there is no spec.
- (b) Go on as if there were no spec ("no spec available").

Default: (a)
