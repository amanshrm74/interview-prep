# Re-record only the narration paragraphs that changed, and splice them into the existing MP3s.
# usage: python3 tools/patch_audio.py <dir with the previous data/> topic...
import json, os, subprocess, sys
import numpy as np
sys.argv, args = [sys.argv[0]], sys.argv[1:]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gen_audio.py')).read().split('for topic in sys.argv[1:]:')[0]
__file__ = os.path.abspath(__file__); exec(src)
old_root, topics = args[0], args[1:]
def load_from(d, topic):
    js = f"import('{d}/{topic}/audio.js').then(m=>console.log(JSON.stringify(m.default)))"
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js]))
def flat(d):
    return {'_intro': [['intro', d['intro']]], '_outro': [['pitch', d['outro']]], **d['lessons']}
def para(text):
    out = []
    for s in sentences(clean(text)): out += [synth(s), np.zeros(int(SR * .22), np.float32)]
    return np.concatenate(out)
for topic in topics:
    a, b = flat(load_from(old_root, topic)), flat(load_from(ROOT + '/data', topic))
    tp = f'{OUT}/{topic}/timings.json'; tm = json.load(open(tp))
    for sid, new in b.items():
        ch = [i for i, p in enumerate(new) if p != a[sid][i]]
        if not ch: continue
        mp3 = f'{OUT}/{topic}/{sid}.mp3'
        raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
        x = np.frombuffer(raw, np.float32); marks = tm[sid]['marks']; assert len(marks) == len(new), sid
        ends = [m[0] for m in marks[1:]] + [len(x) / SR]
        out, nm, t = [], [], 0.
        for i, (show, text) in enumerate(new):
            seg = x[int(marks[i][0] * SR):int(ends[i] * SR)]
            if i in ch:
                seg = para(text)
                if i < len(new) - 1: seg = np.concatenate([seg, np.zeros(int(SR * .55), np.float32)])
            nm.append([round(t, 2), show]); out.append(seg); t += len(seg) / SR
        y = np.concatenate(out); wav = mp3[:-3] + 'wav'; sf.write(wav, y, SR)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '48k', mp3], check=True); os.remove(wav)
        tm[sid] = {'dur': round(len(y) / SR, 2), 'marks': nm}; json.dump(tm, open(tp, 'w'), indent=1)
        print(topic, sid, ch, tm[sid]['dur'], flush=True)
print('DONE')
