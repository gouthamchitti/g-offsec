# G OffSec Library

Download page for the G OffSec books: PDF, EPUB, audiobook (MP3 per chapter or one ZIP) and the Threat Modeling video book.
Served by GitHub Pages at `/books/`. Audio is reused from `content/<book>/audio/`.

Rebuild after editing a book:

```bash
node tools/books/build.js        # covers, PDFs, video-book slides
tools/books/build.sh             # EPUBs (pandoc) + video book (ffmpeg); ONLY=threatmodel to limit
python3 tools/books/catalog.py   # books/catalog.json
```
