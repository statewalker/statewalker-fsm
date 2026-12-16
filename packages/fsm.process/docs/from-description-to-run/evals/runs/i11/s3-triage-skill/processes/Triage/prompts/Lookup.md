Read item `number` on the tracker in the `tracker` variable (`node <tracker>/tracker.mjs show <number>`). `labels` maps canonical roles to the tracker's label strings.

Return the variables `itemKind` (`issue` or `pr`), `title`, `currentCategory` (`bug`, `enhancement` or an empty string) and `currentStates` (a JSON array of the canonical state roles it carries). Change nothing. If the item does not exist, return nothing.
