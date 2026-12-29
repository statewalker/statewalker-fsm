# Assembly: the key

No maker and no reader sees this file. The facts that must hold are in code: `reference.mjs` (what a case leads to), `score.mjs` (what is compared, and the invariants).

## Invariants, whatever the reference says

a motion is decided once · nobody votes twice (no more votes counted than members a vote was heard for) · the majority decides · who has left gets nothing

## Decision points, loops and waits

1. D: a motion comes until 28 days before the meeting; later: `motion-late`.
2. W: a motion waits for two supporters other than its maker, until the invitation.
3. W: the invitation goes out exactly 21 days before.
4. D: at the invitation: motions with support go on the agenda, the others are left out and their maker told.
5. D: a change or withdrawal before the invitation is silent.
6. D: a change after the invitation: until 15 days before: a new agenda to all; later: refused.
7. D/W: a motion withdrawn after the invitation: may be taken over by a supporter until the meeting opens; else it is dead.
8. D: a motion's maker leaves: treated as withdrawn.
9. D: who joins after the invitation gets it, but has no vote.
10. D: a returned mail: the office telephones, once a member.
11. D: members with no mail address get letters.
12. W/D: seven days before: a reminder to those with a vote, no answer and no proxy.
13. D: a proxy: at least 48 hours before; else refused.
14. D: a proxy: the holder has two already: refused.
15. D: a new proxy takes the place of the old one; a refused one leaves the old one.
16. D: the holder leaves the company before the meeting: the proxy is void and the giver told.
17. D: the giver comes in person: the proxy sleeps for that day.
18. D: quorum at the opening of a vote: a third of all with a vote, present or by proxy; else no vote.
19. D: quorum again at the closing; else nothing counts.
20. L: a vote with no quorum may be tried again the same day, everybody votes anew.
21. D: a ballot is valid or refused: in the room, own or held proxy, has a vote, first one, vote open, motion not about that member.
22. D: passed: more yes than no; articles: three quarters.
23. D: at the closing of the meeting: motions undecided go to a second meeting 14 days later.
24. D: at the second meeting no quorum is needed; what is not decided there is dead.
25. L: minutes corrected: made anew and signed again, until they are signed.
26. L/W: the chair is asked again every 14 days until the minutes are signed.
27. W: 60 days after the signing: a task not done is overdue, once.
28. D: the responsible person has left: the office must find another, and no `your-task`.
29. D: the fee counts from the moment it is paid, also during the meeting.
