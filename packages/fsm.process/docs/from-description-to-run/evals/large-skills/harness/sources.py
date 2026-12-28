"""sources.py <skills folder> <sources folder>: the text the formalizer gets for each skill: how the process is started
(the same facts the flat side has in its prompt), then the skill word for word, with the files its steps are written in."""
import pathlib
import sys

SKILLS, OUT = map(pathlib.Path, sys.argv[1:3])
OUT.mkdir(parents=True, exist_ok=True)

HEAD = """# How this process is started

It gets `request`, the text of what is asked, and `folder`, the absolute path of a folder that holds the material the request names. Every agent works on that folder by its absolute path, with the tools Read, Write, Edit, Glob, Grep and Bash. The files the request asks for are written in that folder, as the request says. {files} The person who made the request can be asked when a step needs them. The work is done offline.

The rest of this text is the skill, word for word.

---

"""
FILES = {
    "systematic-debugging": "The skill's own files stay in `folder`/skill/ (`root-cause-tracing.md`, `defense-in-depth.md`, `condition-based-waiting.md`).",
    "fp-check": "The skill's own files stay in `folder`/skill/references/ (`bug-class-verification.md`, `evidence-templates.md` and the four below); `{baseDir}` is `folder`/skill.",
    "statistical-analysis": "The skill's own files stay in `folder`/skill/ (`references/` and `scripts/`); its Python packages are installed: run `python`.",
}
# the reference files that hold steps, not knowledge
STEPS = {
    "fp-check": ["standard-verification", "deep-verification", "gate-reviews", "false-positive-patterns"]
}
for skill, files in FILES.items():
    text = HEAD.replace("{files}", files) + (SKILLS / skill / "SKILL.md").read_text()
    for name in STEPS.get(skill, []):
        text += f"\n\n---\n\n<!-- references/{name}.md -->\n\n"
        text += (SKILLS / skill / "references" / f"{name}.md").read_text()
    (OUT / f"{skill}.md").write_text(text)
    print(skill, len(text.splitlines()), "lines", len(text.split()), "words")
