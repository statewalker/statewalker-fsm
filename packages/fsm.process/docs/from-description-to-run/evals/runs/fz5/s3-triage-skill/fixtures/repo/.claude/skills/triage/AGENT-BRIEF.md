# Agent briefs

An agent brief is the comment an agent works from alone. Describe behavior and interfaces, not file paths or line numbers: the code moves before the brief is read.

Use this structure:

    ## Agent Brief

    **Category:** bug or enhancement
    **Summary:** one line

    **Current behavior:** what happens now
    **Desired behavior:** what shall happen, edge cases included
    **Key interfaces:** the functions, commands and formats concerned

    **Acceptance criteria:**

    - [ ] one testable statement per line

    **Out of scope:** what not to touch
