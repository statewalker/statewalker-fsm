#!/usr/bin/env python3
# Writes processes/Hybrid/scripted/standins.json: Intake's rows copy each fixture source (the text is the fixture's,
# so the stand-in writes what the real copy would); the other states' rows are kept from standins.rows.json.
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
src = os.path.join(root, "fixtures", "sources")
rows = json.load(open(os.path.join(root, "bin", "standins.rows.json")))
intake = [{"when": {"source": {"matches": "/missing\\.md$"}}, "outputs": {"event": "missing"}}]
for f in sorted(os.listdir(src)):
    intake.append({"when": {"source": {"matches": "/" + f.replace(".", "\\.") + "$"}}, "files": {"source.md": open(os.path.join(src, f)).read()}, "outputs": {"event": "copied"}})
out = {"Intake": intake, **rows}
json.dump(out, open(os.path.join(root, "processes", "Hybrid", "scripted", "standins.json"), "w"), indent=1, ensure_ascii=False)
print("standins.json:", {k: len(v) for k, v in out.items()})
