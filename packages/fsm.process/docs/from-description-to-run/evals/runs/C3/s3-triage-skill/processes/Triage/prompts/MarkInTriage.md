Read the file at `trackerConfig` first: it says how to reach the tracker, whether external PRs are requests, who counts as external and how a bare `#42` resolves. Name the tracker's repository in every command. `labelMapping` gives the tracker's label for each canonical role: read and set those labels, and use canonical names in what you return.

On the item `item.ref`, set the label of `needs-triage` and remove the labels of the other four state roles. Leave category and all other labels as they are; post no comment, close nothing.

Then read the item's labels back and return `markedLabels`, every label it carries now, and `event` `marked`. When you were sent back, read the labels again and correct only what is wrong.

If the tracker or its config cannot be reached, change nothing, return nothing and say what is missing.
