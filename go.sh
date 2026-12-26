#!/bin/bash
# 구역 다시 만들기: ./go.sh 표본수 [구역...]  (지형과 모든 구역의 형상을 만들고, 적은 구역만 빛을 굽는다)
cd "$(dirname "$0")" || exit 1; B=${PY:-$([ -x .venv/bin/python ] && echo .venv/bin/python || echo python3)}; $B -c 'import bpy' || { echo "bpy 가 든 파이썬을 PY=자리 로 알려 주세요"; exit 1; }
N=${1:-16}; shift; : > bake.log
$B terrain.py > terrain.log 2>&1; $B treesites.py > /dev/null 2>&1; $B build_ground.py > ground.log 2>&1 || { echo "Error 형상" >> bake.log; echo 끝 >> bake.log; exit 1; }
for z in ${@:-gorge}; do $B bake.py $z $N >> bake.log 2>&1 && $B pack.py $z >> bake.log 2>&1; done
$B sea_map.py > sea.log 2>&1; $B build_world.py > /dev/null; echo 끝 >> bake.log
