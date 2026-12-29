---
name: deploy
description: Publishes the Panini site (check, version bump, commit, push, report).
disable-model-invocation: true
---
# Deploy the Panini site

Only Michael starts this, by typing /deploy. If the message mentions it without asking for it now ("don't /deploy yet"), don't deploy. If the message asks for a fix first, do the fix, then deploy.

Work in the site's repo, `sevillamichael.github.io/`. If any step fails, stop and tell Michael.

1. **Look at what changed:** copy the agents in use into the repo (`cp ../.claude/agents/*.md .claude/agents/`), then `git status` and `git diff --stat`. Nothing changed: say so and stop. Something you can't explain: ask before going on.
2. **Check:** run `scripts/revisar/revisar.sh`. No "CHECK PASSED", no deploy.
3. **Bump in `index.html`:** the badge (last number +1; middle number for a big new feature) and the `?v=` of each js/css file that changed, only those.
4. **Commit:** add the changed files by name. Message: `vX.Y.Z: what changed`, ending with the session's Co-Authored-By line. The author email must be the GitHub noreply address already in the repo's git config.
5. **Push** to `main`.
6. **Look at the live site once** for the new version. Still the old one: say GitHub Pages is rebuilding. Don't check again.
7. **Storage,** as % of GitHub Pages' 1 GB: run `scripts/revisar/espacio.sh`.
8. **Log it:** one line in `../scanner/HISTORIAL.md` with version, date, commit, what changed and the next badge.

## Report
"Done.", then short lines: version and commit, what it carries, live or still rebuilding, site %. Add the repo % only if it's 5+ points above the site's, and suggest removing old photo versions from the history. Never squash: it empties the GitHub graph.
