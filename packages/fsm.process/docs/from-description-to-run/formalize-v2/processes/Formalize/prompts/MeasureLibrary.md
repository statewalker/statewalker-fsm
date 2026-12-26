Count the size of the library in the work folder. Read `workFolder` with `read_data`, list that folder, and count from its files. Change nothing there.

Return `measures`:

- `processes`: the process folders of the library;
- `states`: the states in all their charts, nested ones and composites included;
- `rules`: the event rules in all their tables;
- `promptWords`: the words in all the prompt files;
- `paths`: the path files, one for each scripted run.

Count with `Bash` commands, not by eye. Return `event`: `measured`.

When the previous visit was sent back, correct only what the reason names.

Done when `measures` holds all five counts of the library as it stands, with `processes` and `states` above 0.
