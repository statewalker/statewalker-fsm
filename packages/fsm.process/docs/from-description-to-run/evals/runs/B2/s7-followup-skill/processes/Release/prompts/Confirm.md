A green job is no proof that npm serves the versions. Run `npm view <name>@<version> version` for each package of
`packages`; npm may take a few minutes, so try again for a while.

Return `served`: `[{ name, version }]`, what npm shows, and `event` `versionsServed` when every package is there at its version. Else
return `event` `notServed` and `absent`, the versions npm does not serve.
