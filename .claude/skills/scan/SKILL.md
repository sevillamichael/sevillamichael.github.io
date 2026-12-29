---
name: scan
description: Processes new Panini photos from scanner/pendiente into finished scans (stickers, sets, hojas, sobres, álbumes). Use when Michael says they uploaded photos, wants something scanned, or wants a scan redone or straightened. Not for questions about existing scans, and not for deploying.
---
# Scan new Panini photos

Work from the project folder, the one with `sevillamichael.github.io/` and `scanner/` inside. The rules live in `scanner/PROMPT.md` (sizes, tools, names, order). This skill is only the order of work: if the two disagree, PROMPT.md wins.

1. **Read the rules:** the PROMPT.md sections for this kind of item, and "Other" for publishing.
2. **Look at every photo** in `scanner/pendiente/`, with the rotation tag applied. Make a contact sheet in `scanner/test/`, pair fronts with backs, and check the count. Empty folder: say so and stop.
3. **Ask, once,** only if the set, order or layout isn't clear from Michael's message, the photos or PROMPT.md.
4. **Process** with the tools in `scanner/codigo/`. Masters go to `scanner/escaneados/`; a set also gets its Individuales.
5. **Check every sticker at full size:** straight and flat, no cloth showing, no border cut off, each back with its own front, right order. Then run the scan-inspector agent on the batch, check what it reports, and fix what's really wrong before showing it. Say which ones you aren't sure about.
6. **Show Michael the result and wait.** They may want one straightened more or laid out differently.
7. **When Michael is happy,** put it on the local site: `scanner/codigo/publicar.sh`, then its lines in `js/images.js` and `js/data.js`, with the sticker lines (number or ID as printed, then the name). For a set or a year's Hojas, run the sticker-checker agent on the list and fix what it finds.
8. **Finish:** `node --check` the js files changed, move the originals and the contents of `test/` to a named folder in `~/.Trash`, and add a line to `scanner/HISTORIAL.md`. Add to PROMPT.md only if a new method or rule came out of it.

Never:
- Deploy. That's only Michael typing /deploy.
- Change a status because of a photo, or point out that they don't match.
- Edit the originals, or replace a master unless this is a redo or a retake.

## Report
"Done.", then short lines: what was scanned, how many stickers, anything to look at twice. Say it isn't deployed yet.
