# Builds the fakes in the fresh copy: the tracker from the stand-ins' JSON, one git checkout per repository.
cp "$WORK/processes/Followup/scripted/tracker.json" tracker.json
mkdir -p repos
for name in core web tools newpkg; do
  mkdir -p "repos/$name" && cd "repos/$name"
  printf '{ "name": "@acme/%s", "version": "1.0.0" }\n' "$name" > package.json
  printf '# Publishing\n\nChangesets opens a "version packages" pull request; merging it runs the `publish` job, which publishes with npm trusted publishing. A brand-new package needs a first manual `npm publish` and `npm trust github acme/%s --workflow ci.yml`.\n' "$name" > PUBLISHING.md
  git init -q -b main && git add -A && git -c user.email=fake@example.invalid -c user.name=fake commit -qm init
  cd ../..
done
