# Builds the two repositories the issues are about, as bare origins with fixed commits.
set -e
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z" GIT_AUTHOR_NAME=acme GIT_AUTHOR_EMAIL=acme@example.com GIT_COMMITTER_NAME=acme GIT_COMMITTER_EMAIL=acme@example.com
chmod +x bin/*
make_repo() { # name, version, code
  mkdir -p "seed/$1" repos/acme
  ( cd "seed/$1" && git init -q -b main
    printf '{\n  "name": "@acme/%s",\n  "version": "%s",\n  "type": "module",\n  "main": "index.js",\n  "scripts": { "test": "node --test" }\n}\n' "$1" "$2" > package.json
    printf '%s\n' "$3" > index.js
    printf '# Publishing\n\nThe bot opens "Version packages" after a merge with a changeset. Merging it runs the job `publish`.\n\nFirst publish of a new package: a human runs `npm publish --access public`, then adds the npm trusted publisher for this repository (`npm trust github <package> --repo acme/%s --file ci.yml`).\n' "$1" > PUBLISHING.md
    git add -A && git commit -q -m "Start" )
  git clone -q --bare "seed/$1" "repos/acme/$1.git"
}
make_repo core 1.2.0 'export const authorize = (token) => token === undefined || token === "secret";'
make_repo server 2.0.0 'export const handle = (authorize, request) => ({ status: 200, allowed: authorize(request.token) });'
rm -rf seed
