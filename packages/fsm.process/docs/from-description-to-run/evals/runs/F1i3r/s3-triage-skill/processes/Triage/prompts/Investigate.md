Assess the item named by `item` on the tracker that `trackerConfig.tracker` describes, against the
checkout at the path `repository`. Only read: change nothing on the tracker or in the checkout.

1. Read the full item: body, comments, labels, author and dates; for a pull request, the diff too.
2. Read any prior triage notes. Work out which of their outstanding questions the reporter has
   answered. A question already resolved is never listed as open again.
3. Explore the codebase using the project's domain glossary (`GLOSSARY.md`), respecting the ADRs in
   the area.
4. Redundancy: search for an existing implementation of the requested behavior by domain concept,
   not only by the request's wording, and record where you looked. If it exists, the recommendation
   is `wontfix` with `closeReason` `alreadyImplemented`.
5. Prior rejection: read `.out-of-scope/*.md` and note any that resembles this request. A missing
   folder means there is none.
6. Recommend one category (`bug`: something is broken; `enhancement`: new feature or improvement)
   and one state:
   - `needs-triage`: the maintainer still needs to evaluate;
   - `needs-info`: waiting on the reporter for more information;
   - `ready-for-agent`: fully specified, an agent can take it unattended (for a pull request: an
     agent takes the next step on the diff);
   - `ready-for-human`: needs human implementation (for a pull request: ready for a human to merge);
   - `wontfix`: will not be actioned.

Return the variable `assessment`, an object with:

- `currentLabels`: the variable `currentLabels` as given;
- `context`: what the item asks, including the reporter's reproduction steps for a bug or what the
  diff claims to do for a pull request;
- `resolved`: what prior notes and replies settled (`[]` when nothing);
- `openQuestions`: what is still unanswered (`[]` when nothing);
- `searched`: the places you searched for an existing implementation;
- `existingImplementation`: where the behavior already lives; leave it out when you found none;
- `priorRejections`: each resembling `.out-of-scope/` file with why it resembles (`[]` when none);
- `category`, `state`;
- `closeReason`: `alreadyImplemented` or `rejected`, only when `state` is `wontfix`;
- `reasoning`: why that category and state;
- `codebaseSummary`: a brief summary of the code relevant to the request, saying whether it is
  already implemented.

Return the variable `event`: `investigated`. If the item or the checkout cannot be read, return no
variables.
