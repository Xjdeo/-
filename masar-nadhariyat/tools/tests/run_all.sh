#!/usr/bin/env bash
# يشغّل فحص البيانات ثم اختبارات المتصفح كلها، ويطبع نتيجة كل ملف.
# الاستعمال (من جذر masar-nadhariyat):  bash tools/tests/run_all.sh
# يحتاج خادمًا على 8090؛ يُشغَّل تلقائيًا إن لم يكن قائمًا. واللقطات تُكتب في $OUT (الافتراضي مجلد مؤقت).
cd "$(dirname "$0")/../.." || exit 1
export OUT="${OUT:-$(mktemp -d)/}"
curl -s -o /dev/null http://localhost:8090/ || { nohup python3 -m http.server 8090 --directory "$PWD" >/dev/null 2>&1 & sleep 1; }
echo "== validate nomow"; node tools/validate.js nomow 2>&1 | tail -1
echo "== validate dhakaa"; node tools/validate.js dhakaa 2>&1 | tail -1
for t in e2e acts hue dd bank figs dd_bank390 table dhakaa; do
  echo "== $t"; timeout 400 node "tools/tests/$t.js" 2>&1 | tail -3
done
echo "== screenshots in $OUT"
