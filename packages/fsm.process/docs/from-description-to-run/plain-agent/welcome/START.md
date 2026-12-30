# Before the welcome begins

This belongs to [REAL-CASE.md](../REAL-CASE.md). `source.md` here is a **draft**: I made it up. It is not how it is done with you until the lead has corrected it.

## 1. The lead corrects the text (about 20 minutes)

Copy this folder to a place outside the repository and change `source.md` there. No names of people. Ask yourself at each step: is it really so with us? Above all:

- [ ] Are these the people? Is somebody missing, such as reception?
- [ ] Who decides who the buddy is?
- [ ] How long do the computer and the accounts take? Is "2 working days before" right?
- [ ] What does the new colleague need on the first day without which it can not begin?
- [ ] Who writes to the new colleague, and when?
- [ ] What do you do when somebody does not answer? After how many days?
- [ ] What may the others not know?

## 2. Is this the right case?

- [ ] Somebody really begins in one to four weeks, and the lead has not asked for everything already
- [ ] The new colleague is an adult, and there is no dispute about the job
- [ ] The team has no objection to being part of a test

## 3. Ask the people

**The four others** (team lead, buddy, computer, desk). The agent reads their words, so all four have to agree:

> Hello, a new colleague begins with us on [date], and I look after the welcome. We want to try something with it: an AI agent reads our messages about the welcome and proposes what it would have written. It sends nothing and decides nothing. I write to you myself as always, and compare.
> For that, our messages about the welcome go to the provider of the AI model ([name], under [terms or contract]), with roles such as "buddy" instead of names. The folder is on my computer, only I can read it, and I delete it on [date]. We keep how often the proposals were good or bad, without names and without your words.
> Is that all right for you? No is a good answer and has no consequences. You can also change your mind later: then we stop, and I delete the folder.

**The new colleague.** Somebody who is just beginning can hardly say no. So their words stay out: do not put into the tool what they write, nor their name, nor anything personal about them. Tell them all the same, and take another case if they do not like it:

> We are trying an AI agent that proposes messages to the colleagues who prepare your computer and your desk. It does not get your name or your messages, and it sends nothing. If you would rather not have that, tell me; it changes nothing for you.

## 4. Make the plan and begin

In the folder `plain-agent`; `<welcome>` is the copy outside the repository, `<case>` a new folder beside it.

```
node ../small-guide/run.mjs ../small-guide/make-plan.ts <welcome>/source.md <welcome>
```

This writes open questions into `questions.json`. The lead answers them in `answers.json`, as `[{"question": "...", "answer": "..."}]`. The **same command again** then makes the plan. The lead reads `plan.md` and says what is wrong in it. Then:

```
node ../small-guide/run.mjs case.ts <case> new <welcome> "Somebody begins on <date>." \
  alongside limit:5 delete:<date> \
  "Team lead=team lead of the new colleague" "Buddy=from the team, if named already" \
  "Computer=looks after computers and accounts" "Desk=looks after desk and key"
```

Leave out whoever does not take part yet, and add them later with `join`. After that, REAL-CASE.md from step 5.
