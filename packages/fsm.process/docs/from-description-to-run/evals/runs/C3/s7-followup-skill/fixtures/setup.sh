#!/usr/bin/env bash
# Builds the bare repositories repos/acme/{core,app} (main, with a version pull request's branch) and makes root a git
# repository. Fixed dates and names, so the commits are the same in every run.
set -eu
cd "$(dirname "$0")"
export GIT_AUTHOR_NAME=acme GIT_AUTHOR_EMAIL=acme@example.invalid GIT_COMMITTER_NAME=acme GIT_COMMITTER_EMAIL=acme@example.invalid
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
chmod +x bin/*
rm -rf repos build; mkdir -p repos/acme build
make() { # <name> <index.js>
  git init -q -b main "build/$1"; (cd "build/$1"
    printf '{\n  "name": "@acme/%s",\n  "version": "1.3.0",\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n' "$1" > package.json
    printf '%s\n' "$2" > index.js
    printf 'import assert from "node:assert";\nimport test from "node:test";\nimport * as m from "./index.js";\n\ntest("loads", () => assert.ok(m));\n' > index.test.js
    printf '# Publishing\n\nThe pull request "version packages" releases; merging it starts the job `publish`.\nFirst publish, by hand: `npm publish --access public`, then `npm trust github @acme/%s --repo acme/%s --file ci.yml`.\n' "$1" "$1" > PUBLISHING.md
    git add -A; git commit -qm "Start @acme/$1"
    git checkout -qb changeset-release/main; sed -i 's/1.3.0/1.4.0/' package.json; git commit -qam "version packages"; git checkout -q main)
  git clone -q --bare "build/$1" "repos/acme/$1"
}
make core 'export const check = (token, scope) => !token.scopes || token.scopes.includes(scope);'
make app 'export const session = (token) => ({ open: Boolean(token) });'
rm -rf build
node -e 'const f=".server/state.json",fs=require("fs"),s=JSON.parse(fs.readFileSync(f));for(const r of ["core","app"])s.prs[`acme/${r}#80`]={title:"version packages",body:"",state:"OPEN",headRefName:"changeset-release/main",comments:[]};fs.writeFileSync(f,JSON.stringify(s,null,2))'
(cd root && git init -q -b main && git add -A && git commit -qm "Process documents")
