# Writing an agent brief

An agent brief is a tracker comment an AFK agent can act on without asking anyone. Write it so it stays true
while the code changes: name behaviours and domain terms (GLOSSARY.md), and code paths only as pointers.

Structure (Markdown, these headings, in this order):

    ## Agent Brief

    **Category:** bug | enhancement
    **Summary:** one paragraph: what is wrong or wanted, in domain terms.

    ### Current behaviour
    ### Desired behaviour
    ### Key interfaces
    (code paths the change will touch, from the codebase exploration and the verification)
    ### Acceptance criteria
    - [ ] one checkable statement per line
    ### Out of scope

For a pull request add, after the summary, `**Next step on the diff:**` and what the agent should do with the
attached code.

A brief for a human (`ready-for-human`) has the same structure and adds, last, `### Why this needs a human`:
judgment calls, external access, design decisions or manual testing that keep it from being delegated. For a
pull request ready for a human it says it is ready for a human to merge.
