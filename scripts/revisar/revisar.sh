#!/bin/zsh
# revisar.sh: the pre-deploy check. Syntax, every referenced image on disk (and none unused), then every main view at
# 1440 and 393 (errors, sideways overflow, wrapped labels, failed images). Prints only problems and a summary.
HERE=${0:A:h}; SITE=${SITE:-$HERE/../..}; SITE=${SITE:A}; TMP=${TMPDIR:-/tmp}/panini-revisar; mkdir -p $TMP
cd $SITE || exit 1
fail=0
# 1. Syntax of the page's scripts
cat js/data.js js/images.js js/app.js js/search.js > $TMP/all.js
r=$(osascript -l JavaScript -e "ObjC.import('Foundation'); const s=\$.NSString.stringWithContentsOfFileEncodingError('$TMP/all.js',4,null).js; try{new Function(s);'ok'}catch(e){'syntax error: '+e}")
[ "$r" = ok ] && echo "syntax: ok" || { echo "$r"; exit 1; }
# 2. Images: everything referenced exists, nothing on disk unused
(cat js/data.js js/images.js $HERE/datos.js) > $TMP/datos_run.js
osascript -l JavaScript -e "ObjC.import('Foundation'); const o=eval(\$.NSString.stringWithContentsOfFileEncodingError('$TMP/datos_run.js',4,null).js); \$.NSString.alloc.initWithUTF8String(o).writeToFileAtomicallyEncodingError('$TMP/datos.json',true,4,null); ''" >/dev/null
python3 - $TMP/datos.json <<'PY' || fail=1
import json, os, sys, subprocess
d = json.load(open(sys.argv[1])); refs = set(d["files"])
missing = sorted(f for f in refs if not os.path.exists(f))
tracked = subprocess.run(["git", "ls-files", "assets"], capture_output=True, text=True).stdout.split()
local = subprocess.run(["git", "ls-files", "-o", "--exclude-standard", "assets"], capture_output=True, text=True).stdout.split()
unused = sorted(f for f in tracked + local if f.endswith((".jpg", ".png", ".avif")) and f not in refs)
print(f"images: {len(refs)} referenced, {len(missing)} missing, {len(unused)} unused, {len(d['noPreview'])} without a preview size")
for f in missing[:10]: print("  missing:", f)
for f in unused[:10]: print("  unused:", f)
for f in d["noPreview"][:10]: print("  no SET_PREVIEWS size:", f)
sys.exit(1 if missing or d["noPreview"] else 0)
PY
# 3. Views at both sizes, in parallel
if [ ! -x $TMP/vista ] || [ $HERE/vista.swift -nt $TMP/vista ]; then swiftc -O -suppress-warnings $HERE/vista.swift -o $TMP/vista || exit 1; fi
R=("" tracker tracker/tengo tracker/falta tracker/de-camino messi messi/galeria messi/galeria/hojas ronaldo ronaldo/galeria/albumes mbappe mbappe/de-camino galeria/sobres galeria/postales galeria/variantes galeria/hojas galeria/otros 1982/postales/falta)
for y in 1970 1974 1978 1982 1986 1990 1994 story 1998 2002 2006 2010 2014 2018 2022 2026; do R+=("$y" "$y/sobres" "$y/albumes" "$y/sets"); done
# views <width> <worker> <workers>: every workers-th route, so several run at once
views() { local i=0; for r in "${R[@]}"; do (( i++ % $3 == $2 )) || continue; sed "s#__ROUTE__#$r#" $HERE/vista.js > $TMP/vista_$1_$2.js
  echo "$1 /$r $($TMP/vista "file://$SITE/index.html" $1 $TMP/vista_$1_$2.js 3 2>&1 | tail -1)"; done > $TMP/vistas_$1_$2.txt }
for w in 1440 393; do for k in 0 1 2; do views $w $k 3 & done; done; wait
cat $TMP/vistas_1440_*.txt > $TMP/vistas_1440.txt; cat $TMP/vistas_393_*.txt > $TMP/vistas_393.txt
python3 - $TMP/vistas_1440.txt $TMP/vistas_393.txt <<'PY' || fail=1
import json, sys
bad, n, cut = 0, 0, 0
for f in sys.argv[1:]:
    for line in open(f):
        w, route, res = line.rstrip("\n").split(" ", 2); n += 1
        try: r = json.loads(res)
        except Exception: print(f"  {w} {route}: {res[:120]}"); bad += 1; continue
        cut += r["cut"]
        probs = [k + ": " + ", ".join(map(str, r[k])) for k in ("errs", "wraps", "broken") if r[k]] + (["sideways overflow"] if r["over"] else [])
        if probs: bad += 1; print(f"  {w} {route}: " + " | ".join(probs))
print(f"views: {n} checked, {bad} with problems ({cut} names shortened with … to fit, expected on the iPhone)")
sys.exit(1 if bad else 0)
PY
[ $fail = 0 ] && echo "CHECK PASSED" || echo "CHECK FAILED"
exit $fail
