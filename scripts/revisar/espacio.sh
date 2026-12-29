#!/bin/zsh
# espacio.sh: the site's and the repo's size as % of GitHub Pages' 1 GB, for the deploy report
cd ${0:A:h}/../.. || exit 1
git ls-tree -r -l HEAD | awk '{s+=$4} END {printf "site %.0f MB %.1f%%\n", s/1048576, s/1073741824*100}'
git rev-list --objects --all | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' | awk '$1=="blob"{s+=$2} END {printf "repo %.1f%%\n", s/1073741824*100}'
