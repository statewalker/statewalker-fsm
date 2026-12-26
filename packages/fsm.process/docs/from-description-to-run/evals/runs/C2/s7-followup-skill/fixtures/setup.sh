# Builds what cannot be committed: a bare repository per project (the origin the lanes push to) and an empty workspace.
mkdir -p workspace
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
for r in core app; do
  t=.server/tmp-$r; cp -R ".server/src/$r" "$t"
  git -C "$t" init -q -b main && git -C "$t" add -A && git -C "$t" -c user.name=acme -c user.email=acme@example.invalid commit -qm "acme/$r"
  mkdir -p .server/git/acme && git clone -q --bare "$t" ".server/git/acme/$r.git" && rm -rf "$t"
done
