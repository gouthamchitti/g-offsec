#!/usr/bin/env python3
"""Writes books/catalog.json (sizes, durations, chapter list) for the library web app.
Run after build.js and build.sh."""
import html
import json
import re
import os
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
meta = json.load(open(os.path.join(ROOT, 'tools/books/meta.json')))
lib = json.load(open(os.path.join(ROOT, 'content/library.json')))


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True).stdout.strip()
    if not out:
        raise RuntimeError(f'ffprobe could not read the duration of {path}')
    return round(float(out))


def size(rel):
    return os.path.getsize(os.path.join(ROOT, rel))


books = []
DOMAINS = {11: 'Web apps', 12: 'Web apps', 13: 'Web apps', 14: 'APIs', 15: 'APIs', 16: 'Cloud', 17: 'Cloud',
           18: 'Mobile & endpoint', 19: 'Identity', 20: 'Enterprise IT', 21: 'Enterprise IT', 22: 'Data & AI',
           23: 'OT / ICS', 24: 'OT / ICS', 25: 'IoT & emerging'}


def headings(bid, book):
    """Runbooks (TM-R..) and scenarios (SC-..) with the chapter they live in."""
    out = []
    for i, c in enumerate(book['chapters'], 1):
        src = open(os.path.join(ROOT, 'content', bid, c['file'])).read()
        for mt in re.finditer(r'<h[12][^>]*>(.*?)</h[12]>', src, re.S):
            t = html.unescape(re.sub(r'<[^>]+>', '', mt.group(1))).replace('\n', ' ').strip()
            hm = re.match(r'((?:SC|TM-R)-?\d+) · (.+)', t)
            if hm:
                out.append({'code': hm.group(1), 'title': hm.group(2), 'chapter': i, 'domain': DOMAINS.get(i, 'Method')})
    return out


# Only books marked "published" in meta.json are listed; the others stay in the repo for later.
for entry in lib:
    bid = entry['id']
    m = meta[bid]
    if not m.get('published'):
        continue
    book = json.load(open(os.path.join(ROOT, 'content', bid, 'book.json')))
    chapters = []
    for i, c in enumerate(book['chapters'], 1):
        audio = f'content/{bid}/audio/{i:03d}.mp3'
        ch = {'title': c['title']}
        if os.path.exists(os.path.join(ROOT, audio)):
            ch.update(audio='../' + audio, size=size(audio), seconds=duration(os.path.join(ROOT, audio)))
        chapters.append(ch)
    files = {}
    for kind, name in (('pdf', m.get('pdf', f"{m['slug']}.pdf")), ('epub', f"{m['slug']}.epub"), ('video', f"{m['slug']}-video-book.mp4")):
        rel = f'books/files/{bid}/{name}'
        if os.path.exists(os.path.join(ROOT, rel)):
            files[kind] = {'href': f'files/{bid}/{name}', 'size': size(rel)}
            if kind == 'video':  # exact chapter start times from the MP4's chapter markers
                info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_chapters', '-of', 'json', os.path.join(ROOT, rel)],
                                                 capture_output=True, text=True).stdout or '{}')
                files[kind]['chapters'] = [round(float(c['start_time']), 3) for c in info.get('chapters', [])]
    poster = f'books/files/{bid}/poster.jpg'
    pdf = os.path.join(ROOT, f'books/files/{bid}/' + m.get('pdf', f'{m["slug"]}.pdf'))
    info = subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout
    pages = next((int(l.split()[-1]) for l in info.splitlines() if l.startswith('Pages:')), None)
    books.append({
        'id': bid, 'title': book['title'], 'slug': m['slug'], 'category': m['category'], 'emoji': m['emoji'],
        'accent': m['accent'], 'tagline': m['tagline'], 'blurb': m['blurb'], 'featured': bool(m.get('featured')),
        'subtitle': m.get('subtitle'), 'series': m.get('series'), 'edition': m.get('edition'), 'motto': m.get('motto'),
        'author': m.get('author'),
        'words': entry.get('words'), 'pages': pages, 'cover': m.get('cover', f'covers/{bid}.svg'),
        'poster': poster[len('books/'):] if os.path.exists(os.path.join(ROOT, poster)) else None,
        'audioSeconds': sum(c.get('seconds', 0) for c in chapters),
        'audioBytes': sum(c.get('size', 0) for c in chapters),
        'files': files, 'chapters': chapters, 'sections': headings(bid, book),
    })

books.sort(key=lambda b: not b['featured'])
out = {'author': (books[0].get('author') if books else None) or 'Goutham Kumar', 'apk': 'https://github.com/gouthamchitti/g-offsec/releases/tag/v1.0.0', 'books': books}
json.dump(out, open(os.path.join(ROOT, 'books/catalog.json'), 'w'), ensure_ascii=False, indent=1)
print('wrote books/catalog.json', len(books), 'books')
