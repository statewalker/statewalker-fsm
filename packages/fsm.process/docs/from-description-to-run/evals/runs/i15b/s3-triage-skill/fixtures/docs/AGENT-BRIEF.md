# Agent briefs

An agent brief is a durable comment an AFK agent can act on without re-reading the thread. It is
posted as one comment, after the AI disclaimer line, with exactly these headings, in this order:

    ## Agent Brief
    ### Problem            what is wrong or missing, in the project's domain terms (GLOSSARY.md)
    ### Acceptance criteria  a checklist of observable results (`- [ ] …`)
    ### Pointers           code paths, the verification result and how to reproduce or test
    ### Out of scope       what the agent must not change

For `ready-for-human`, add after `### Out of scope`:

    ### Why not delegated  the judgment calls, external access, design decisions or manual testing it needs

Keep it free of conversation ("as discussed above"): it must stand alone.
