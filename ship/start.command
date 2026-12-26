#!/bin/bash
# 두 번 누르면 이 컴퓨터 안에서만 보이는 작은 서버를 띄우고 브라우저를 연다. 이 창을 닫으면 끝난다
cd "$(dirname "$0")" || exit 1
S=server; R="$PWD/site"; P=${PORT:-8790}
if [ ! -f "$R/index.html" ]; then echo "The site folder is missing. Unzip everything, then run this again."; read -r -p "Press Enter to close."; exit 1; fi
busy(){ (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }
for _ in $(seq 20); do busy "$P" || break; P=$((P+1)); done
# 맥의 /usr/bin/python3 은 개발 도구가 없으면 설치 창만 띄우므로, 그때는 건너뛴다
py(){ local p; p=$(command -v python3) || return 1; if [ "$p" = /usr/bin/python3 ] && [ "$(uname)" = Darwin ]; then xcode-select -p >/dev/null 2>&1 || return 1; fi; python3 -c 'import http.server' 2>/dev/null; }
has(){ command -v "$1" >/dev/null 2>&1; }
run(){ case $1 in
  python3) py && exec python3 $S/serve.py "$P" "$R";;
  ruby) has ruby && ruby -e 'require "socket"' 2>/dev/null && exec ruby $S/serve.rb "$P" "$R";;
  perl) has perl && perl -MIO::Socket::INET -e1 2>/dev/null && exec perl $S/serve.pl "$P" "$R";;
  php) has php && exec php -S "127.0.0.1:$P" -t "$R" >/dev/null 2>&1;;
  esac; return 1; }
( for _ in $(seq 100); do busy "$P" && break; sleep .1; done
  if busy "$P"; then U="http://localhost:$P/"; echo "Opening $U in your browser. Close this window when you are done."; [ -n "$NOOPEN" ] || { has open && open "$U" || { has xdg-open && xdg-open "$U" >/dev/null 2>&1; }; }; fi ) &
W=$!
for x in ${ONLY:-python3 ruby perl php}; do (run "$x"); [ $? -ge 128 ] && exit 0; done
kill $W 2>/dev/null; echo "No program here can start a server. Please use the single-file version (glacier-to-sea.html)."; read -r -p "Press Enter to close."
