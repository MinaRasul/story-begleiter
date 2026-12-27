"""Cut a batch at given (end_of_line, start_of_next) word times.
usage: cut.py raw.mp3 BATCH 'e1,s2 e2,s3 ...'"""
import json, subprocess, sys
raw, name, spec = sys.argv[1], sys.argv[2], sys.argv[3]
items = json.load(open('reels/batches.json'))[name]
pairs = [tuple(map(float, p.split(','))) for p in spec.split()]
assert len(pairs) == len(items) - 1, (len(pairs), len(items))
dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',raw]))
starts = [0.0] + [s - min(0.06, (s - e) / 2) for e, s in pairs]
ends = [e + min(0.12, (s - e) / 2) for e, s in pairs] + [dur]
for a, b, it in zip(starts, ends, items):
    f = '/home/user/story-begleiter/reels/public/audio/' + it['key'] + '.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-i',raw,'-ss',f'{a:.3f}','-to',f'{b:.3f}','-af','afade=t=in:d=0.015,areverse,afade=t=in:d=0.04,areverse,apad=pad_dur=0.15','-c:a','libmp3lame','-b:a','96k',f],check=True)
    print(f'{b-a:5.2f}s  {it["key"]}  {it["text"]}')
