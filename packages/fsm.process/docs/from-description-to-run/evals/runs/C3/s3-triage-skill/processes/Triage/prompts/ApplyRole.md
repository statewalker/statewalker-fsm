Read the file at `trackerConfig` first: it says how to reach the tracker, whether external PRs are requests, who counts as external and how a bare `#42` resolves. Name the tracker's repository in every command. `labelMapping` gives the tracker's label for each canonical role: read and set those labels, and use canonical names in what you return.

On the item `item.ref`, set the labels of `category` and `stateRole`, and remove the labels of every other category and state role. Leave labels outside the mapping alone; post no comment, close nothing.

Then read the item's labels back and return `roleLabels`, every label it carries now. When you were sent back, read them again and correct only what is wrong.

If the tracker or its config cannot be reached, change nothing, return nothing and say what is missing.
