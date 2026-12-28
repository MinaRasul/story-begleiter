#!/bin/sh
# Run inside reels/ after adding recordings or pictures: updates the lists the app checks.
cd "$(dirname "$0")"
ls public/audio/*.mp3 | xargs -n1 basename | sed 's/.mp3//' | python3 -c "import sys,json;json.dump(sorted(l.strip() for l in sys.stdin),open('src/recorded.json','w'),indent=0)"
ls public/bilder/*.jpg | xargs -n1 basename | sed 's/.jpg//' | python3 -c "import sys,json;json.dump(sorted(l.strip() for l in sys.stdin),open('src/pictures.json','w'),indent=0)"
