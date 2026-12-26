`issue` waits on a human. Leave it open, and leave its pull request (`openPullRequest`, 0 when there is none known) open. Post one comment on the issue (`gh issue comment <n> -R <repository>`):

```
Waiting on human: <waitReason>
Pull request: #<openPullRequest>   (leave this line out when it is 0)
1. <each step of waitSteps, numbered>
```

Return `postedRef` (the issue, `owner/repo#n`) and `commentLink`. When you are sent back, read the issue's comments for the link; never post a second one.
