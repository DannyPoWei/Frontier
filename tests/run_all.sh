#!/usr/bin/env bash
# 一次跑完所有測試。需求：node、python3、playwright（pip install playwright）與 Chromium。
# 指定瀏覽器：CHROME_PATH=/usr/bin/google-chrome bash tests/run_all.sh
cd "$(dirname "$0")" || exit 1
fail=0
run(){ echo; echo "=== $*"; "$@" > out/last.log 2>&1; rc=$?; tail -n 3 out/last.log; if [ $rc -ne 0 ] || grep -qE "^FAIL |FAILS: \[[^]]|失敗項目： \[|不符規則的寫入： [1-9]" out/last.log; then echo ">>> 失敗：$*（詳見 out/last.log）"; cp out/last.log "out/fail-$(basename "$2").log"; fail=1; return 1; fi; }
run node smoke_render.js
run node smoke_boss.js
run node test_world_grid.js
run node test_stats.js
run node test_defense_floor.js
run python3 test_levels.py
run python3 test_multiplayer.py || run python3 test_multiplayer.py   # 戰鬥計時偶爾受機器忙碌影響，失敗自動重試一次
run python3 test_life.py
run python3 test_google.py
run python3 test_write_shape.py || run python3 test_write_shape.py && run python3 check_rules.py
echo; [ $fail -eq 0 ] && echo "全部通過" || echo "有測試失敗"
exit $fail
