"""قياس قرينة الطول في بنك أسئلة كتاب (من جذر masar-tarbawi): python3 tools/lencue.py books/<id> [-v]
LONG: الجواب أطول البدائل، SHORT: أقصرها، HI/LO: نسبة طوله إلى متوسط المشتتات فوق ١٫٢ أو تحت ٠٫٨.
الهدف: LONG وSHORT كلٌّ نحو الربع أو أقل، ولا HI/LO إلا في أسئلة بدائلها أسماء ثابتة من المذكرة."""
import sys, runpy, statistics
book = sys.argv[1]
verbose = '-v' in sys.argv
ns = runpy.run_path(book + '/questions_src.py')
Q = ns['Q']
cnt = {}
longest = shortest = hi = lo = 0
rows = []
for q in Q:
    u = q['unit']; cnt[u] = cnt.get(u, 0) + 1
    qid = f"{u}-q{cnt[u]:02d}"
    a = len(q['a']); ds = [len(x) for x in q['d']]
    r = a / statistics.mean(ds)
    L = a > max(ds); S = a < min(ds)
    longest += L; shortest += S; hi += r > 1.2; lo += r < 0.8
    flag = ('LONG ' if L else '') + ('SHORT ' if S else '') + ('HI ' if r > 1.2 else '') + ('LO ' if r < 0.8 else '')
    rows.append((qid, a, ds, r, flag))
n = len(Q)
if verbose:
    for qid, a, ds, r, flag in rows:
        print(f"{qid}\ta={a}\td={ds}\tr={r:.2f}\t{flag}")
print(f"N={n} longest={longest} ({longest/n:.0%}) shortest={shortest} ({shortest/n:.0%}) ratio>1.2={hi} ratio<0.8={lo}")
