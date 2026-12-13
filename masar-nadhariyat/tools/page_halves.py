#!/usr/bin/env python3
"""يولّد نسخ PNG من صور صفحات كتاب للقراءة الدقيقة: الصفحة كاملة، ونصفين مكبَّرين يتداخلان في الوسط.

الاستعمال: python3 tools/page_halves.py books/dhakaa <مجلد الإخراج>
يكتب p-N.png وp-N-top.png (٠–٥٥٪ من الارتفاع) وp-N-bottom.png (٤٥–١٠٠٪)، والنصفان مكبَّران ١٫٢٥ مرة.
"""
import os
import sys
from PIL import Image


def main():
    book, out = sys.argv[1].rstrip('/'), sys.argv[2]
    os.makedirs(out, exist_ok=True)
    pdir = os.path.join(book, 'pages')
    n = 0
    for f in sorted(os.listdir(pdir)):
        if not f.endswith('.webp'):
            continue
        base = f[:-5]
        im = Image.open(os.path.join(pdir, f)).convert('RGB')
        w, h = im.size
        im.save(os.path.join(out, base + '.png'))
        for name, box in (('top', (0, 0, w, int(h * 0.55))), ('bottom', (0, int(h * 0.45), w, h))):
            c = im.crop(box)
            c = c.resize((int(c.width * 1.25), int(c.height * 1.25)), Image.LANCZOS)
            c.save(os.path.join(out, '%s-%s.png' % (base, name)))
        n += 1
    print('pages', n, '->', out)


if __name__ == '__main__':
    main()
