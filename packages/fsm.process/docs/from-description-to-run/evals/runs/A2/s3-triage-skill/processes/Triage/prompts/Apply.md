Apply the decided outcome to the item `item` (`kind`: issue or pr) on the issue tracker. `<repo>/<trackerConfig>` gives the commands; name the repository in each (`-R <tracker>`). Do what follows once, in this order, and nothing else:

1. When `keptFile` is there and not empty, write the text of `kept.md` to `<repo>/<keptFile>`. Do not commit it.
2. When `withComment` is true, post `comment.md` as it is as a comment on the item.
3. Set the roles: the item carries the category role `category` and the state role of `outcome` (`wontfix` for `wontfix-implemented` and `wontfix-rejected`) and no other category or state role. `labels` gives the tracker's label for each canonical role. Leave labels that are no role alone.
4. When the outcome is `wontfix-implemented` or `wontfix-rejected`, close the item.

Then read the item again and return what the tracker shows: `appliedRoles`, the category and state roles it carries, by canonical name; `commentUrl`, the address of the comment you posted (empty when none was due); `closed`, whether it is closed; `keptIn`, the `keptFile` you wrote (empty when none); `problem`, empty; `event`, `applied`.

When the tracker refuses a step, stop there: return `event` `notApplied`, and in `problem` what was refused and what was already done.

When this is a send-back (`## How the previous visit ended`), the change was already made: do none of the steps again, read the item and return the corrected record.
