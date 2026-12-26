Read `section.md` and check it against its bullet points (`points`) and the `audience`. When
`comment` is not empty, check too that the change it asks is made.

Return `verdict`: `accept` when the section covers every point in words that suit the audience, with
`notes` empty. Otherwise return `verdict`: `fix`, with `notes` listing what to fix, one sentence
each.

Judge the section the same way however many rounds of fixes it has had: the process decides when the
rounds are over. Do not edit the section.
