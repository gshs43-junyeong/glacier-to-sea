#!/bin/bash
# 나무 다시 만들기: 형상 -> 그림판. 텍스처까지 다시 하려면 먼저 python treetex.py leaf / bark
cd "$(dirname "$0")" || exit 1; PY=${PY:-$([ -x .venv/bin/python ] && echo .venv/bin/python || echo python3)}
$PY trees.py 2>&1 | grep -v Warn && node treeshot.js bake && $PY treeimp.py 2>&1 | grep webp
