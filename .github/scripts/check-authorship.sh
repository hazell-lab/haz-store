#!/usr/bin/env bash
# fails when a commit in the given range was written or co-written by an ai assistant,
# so the project history (and github's contributors list) only shows its real author.
# usage: check-authorship.sh <base> <head> [branch-name]
set -euo pipefail

base="$1"
head="$2"
branch="${3:-}"
pattern='claude|anthropic\.com'
failed=0

if [ -n "$branch" ] && printf '%s' "$branch" | grep -Eiq '^claude/'; then
  echo "::error::branch '$branch' uses an assistant's default name; rename it before opening the pull request"
  failed=1
fi

# an all-zero base means a new branch: check every commit reachable from head
if printf '%s' "$base" | grep -Eq '^0+$'; then
  range="$head"
else
  range="$base..$head"
fi

while IFS= read -r sha; do
  identity="$(git log -1 --format='%an <%ae>%n%cn <%ce>' "$sha")"
  trailers="$(git log -1 --format='%(trailers:key=Co-authored-by,valueonly)' "$sha")"
  body="$(git log -1 --format='%B' "$sha")"
  if printf '%s\n%s' "$identity" "$trailers" | grep -Eiq "$pattern" || printf '%s' "$body" | grep -iq 'generated with \[claude code\]'; then
    echo "::error::commit $(git log -1 --format='%h %s' "$sha") has assistant authorship or attribution; rewrite it with your own identity"
    failed=1
  fi
done < <(git rev-list "$range")

if [ "$failed" -eq 0 ]; then
  echo "all commits are authored by people"
fi
exit "$failed"
