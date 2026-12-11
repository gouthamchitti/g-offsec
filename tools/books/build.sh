#!/usr/bin/env bash
# EPUB (pandoc) for every book, and the video book (ffmpeg) for books with "video": true.
# Run after: node tools/books/build.js
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
META=tools/books/meta.json
for id in ${ONLY:-$(python3 -c "import json;print(' '.join(json.load(open('$META'))))")}; do
  slug=$(python3 -c "import json;print(json.load(open('$META'))['$id']['slug'])")
  title=$(python3 -c "import json;print(json.load(open('content/$id/book.json'))['title'])")
  video=$(python3 -c "import json;print(json.load(open('$META'))['$id'].get('video',False))")
  tmp="tools/books/.tmp/$id"; out="books/files/$id"
  mapfile -t chapters < <(python3 -c "import json;[print('content/$id/'+c['file']) for c in json.load(open('content/$id/book.json'))['chapters']]")
  echo "[$id] epub"
  pandoc -f html+raw_html "${chapters[@]}" -o "$out/$slug.epub" \
    --metadata title="$title" --metadata author="Goutham Kumar" --metadata lang=en \
    --epub-cover-image="$tmp/cover.png" --toc --toc-depth=1 --split-level=1
  if [ "$video" = "True" ] && [ -z "${SKIP_VIDEO:-}" ]; then
    echo "[$id] video book"
    rm -f "$tmp"/seg-*.mp4 "$tmp/list.txt" "$tmp/chapters.txt"
    printf ';FFMETADATA1\ntitle=%s — Video Book\nartist=Goutham Kumar\n' "$title" > "$tmp/chapters.txt"
    start=0; i=0
    for f in content/$id/audio/*.mp3; do
      i=$((i+1)); n=$(printf %03d $i)
      ffmpeg -v error -y -loop 1 -framerate 1 -i "$tmp/slide-$n.png" -i "$f" \
        -vf scale=960:540 -c:v libx264 -preset slow -tune stillimage -crf 34 -pix_fmt yuv420p -r 1 -g 120 -profile:v main \
        -c:a aac -b:a 32k -ac 1 -ar 24000 -shortest -movflags +faststart "$tmp/seg-$n.mp4"
      echo "file 'seg-$n.mp4'" >> "$tmp/list.txt"
      dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/seg-$n.mp4")
      end=$(python3 -c "print(int($start + $dur*1000))")
      ctitle=$(python3 -c "import json;print(json.load(open('content/$id/book.json'))['chapters'][$i-1]['title'])")
      printf '[CHAPTER]\nTIMEBASE=1/1000\nSTART=%s\nEND=%s\ntitle=%s\n' "$start" "$end" "$ctitle" >> "$tmp/chapters.txt"
      start=$end
    done
    ffmpeg -v error -y -f concat -safe 0 -i "$tmp/list.txt" -i "$tmp/chapters.txt" -map_metadata 1 -map_chapters 1 \
      -c copy -movflags +faststart "$out/$slug-video-book.mp4"
  fi
done
ls -la books/files/*
