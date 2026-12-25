Read the variable `brief` (`subject`, `audience`, `questions`: a list) with `read_data`, and `feedback` if it is set: the requester's comments on the outline they saw. State only what the brief holds; mark anything else as an assumption in a bullet.

Write `outline.md` (if it exists, read it first: `Write` refuses to replace a file it has not read, and after comments revise it rather than start over), in exactly this shape:

```
# <the report's title>

## <heading of the section answering question 1>

- <what the section will say>
- <what the section will say>
```

One `##` section per question, in the order of the questions, each with two or three `- ` bullets, nothing else. After comments, change what they ask for.
