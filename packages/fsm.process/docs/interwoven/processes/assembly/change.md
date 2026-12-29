# A new rule: votes by letter

*From Perpetua Oyelaran-Finch.*

From now on a member can vote on a motion by letter, before the meeting. The office opens the letters and reports each vote (`letter.vote`).

We take a letter from the day the invitation goes out until 48 hours before the meeting. We refuse it if it comes later, if the motion is not on the agenda, if the member joined after the invitation went out, if the motion is about that member, or if they have given a proxy that stands. The member gets `letter-accepted` or `letter-refused`. A new letter on the same motion takes the place of the older one; a refused one changes nothing. If a member gives a proxy that we accept, all their letters are void, and no word is said about it.

If the text of a motion is changed after a letter came, the letters on that motion are void: each of these members gets `letter-void` and may write again, if there is still time.

A letter sleeps while the member is there in person: from the moment they arrive at a meeting it is of no use for that day, even if they go home early.

At a vote, a member who has a vote and whose letter on this motion is good counts as being there for the quorum. At the closing the letters are counted with the votes cast in the room, for every member who has a vote at that moment. If somebody else tries to cast a vote for a member whose letter is good, it is refused with `ballot-refused` as always.

Letters stay good for the second meeting, and new ones may come until 48 hours before it. If a motion is withdrawn, its letters wait: they are good again if somebody takes it over.

Everything else stays as it is.
