# Makes the project's folder a git repository, with a fixed commit.
cd repos/notes
git init -q -b main
git add -A
GIT_AUTHOR_DATE="2026-02-01T09:00:00Z" GIT_COMMITTER_DATE="2026-02-01T09:00:00Z" git -c user.name=maint -c user.email=maint@example.com commit -q -m "The notes tool"
