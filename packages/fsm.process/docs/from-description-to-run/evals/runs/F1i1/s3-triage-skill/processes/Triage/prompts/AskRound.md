Grill the issue or PR in the `request` variable into shape with the maintainer. Call the Skill tool
twice, for "grilling" and "domain-modeling", and follow them, one round of questions per turn.

1. When `answers` is not empty, record what they settle for the last `roundQuestions`: add every
   decision to `established`, sharpen domain terms, and update `glossaryFile` and the ADRs in
   `repository` as decisions land.
2. Keep in `openQuestions` what only the reporter can answer, each specific and actionable.
3. Do not ask what is already in `established`.

Return `established` and `openQuestions` in full, and `event`:

- `asked`, with the next round in `roundQuestions`, when the request still needs fleshing out;
- `shaped`, when it is in shape, or when `stopGrilling` is true.

Post nothing on the tracker.
