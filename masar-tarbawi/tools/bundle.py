"""يجمع ملفات بيانات كل كتاب في ملف واحد books/<id>/data/all.js، وهو الذي يحمّله الموقع ويُنشر وحده.
السبب: حد النشر ٥١٢ ملفًا للإصدار الواحد. المصدر يبقى الملفات المفردة؛ لا تعدّل all.js يدويًّا.
الاستعمال من جذر المشروع بعد أي تعديل في data: python3 tools/bundle.py   (ويكشف node tools/validate.js القديم منه)"""
import glob, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ORDER = ['course', 'questions', 'notes', 'kinds', 'exercises', 'brief', 'ladders']
for d in sorted(glob.glob(os.path.join(ROOT, 'books', '*', 'data'))):
    parts = [open(f, encoding='utf-8').read() for f in (os.path.join(d, n + '.js') for n in ORDER) if os.path.exists(f)]
    with open(os.path.join(d, 'all.js'), 'w', encoding='utf-8') as out: out.write('\n;\n'.join(parts))
    print(os.path.basename(os.path.dirname(d)), len(parts))
