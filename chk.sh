#!/bin/bash
# 모든 모듈의 문법을 본다(그림을 그리기 전에 먼저)
r=0;for f in site/*.js site/act/*.js;do cp "$f" /tmp/_chk.mjs;node --check /tmp/_chk.mjs 2>/tmp/_chk.txt||{ echo "$f";sed -n 2,5p /tmp/_chk.txt|cut -c1-200;r=1;};done;exit $r
