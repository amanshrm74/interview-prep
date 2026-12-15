# Generate natural narration MP3s + timing marks from data/<topic>/audio.js using Kokoro (af_heart).
import json, os, re, subprocess, sys, time
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = ROOT + '/audio'
k = Kokoro('/home/claude/tts/kokoro-v1.0.onnx', '/home/claude/tts/voices-v1.0.bin')
SR = 24000
def load(topic):
    js = f"import('{ROOT}/data/{topic}/audio.js').then(m=>console.log(JSON.stringify(m.default)))"
    return json.loads(subprocess.check_output(['node', '-e', js]))
def clean(t):
    t = t.replace('—', ', ').replace('…', '.').replace('&', ' and ')
    return re.sub(r'\s+', ' ', t).strip()
def sentences(t):
    parts = re.findall(r'[^.!?]+[.!?]+["\')]*|[^.!?]+$', t)
    out, cur = [], ''
    for p in parts:
        p = p.strip()
        if not p: continue
        if len(cur) + len(p) > 300 and cur: out.append(cur); cur = p
        else: cur = (cur + ' ' + p).strip()
    if cur: out.append(cur)
    return out
def synth(text):
    s, sr = k.create(text, voice='af_heart', speed=1.0, lang='en-us')
    return s.astype(np.float32)
def render(paras, path):
    """paras: [(show, text)] -> mp3 + marks [[start_sec, show]]"""
    chunks, marks, t = [], [], 0.0
    for i, (show, text) in enumerate(paras):
        marks.append([round(t, 2), show])
        for j, sent in enumerate(sentences(clean(text))):
            a = synth(sent); chunks.append(a); t += len(a) / SR
            gap = np.zeros(int(SR * 0.22), np.float32); chunks.append(gap); t += 0.22
        if i < len(paras) - 1:
            gap = np.zeros(int(SR * 0.55), np.float32); chunks.append(gap); t += 0.55
    audio = np.concatenate(chunks)
    wav = path.replace('.mp3', '.wav')
    sf.write(wav, audio, SR)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '48k', path], check=True)
    os.remove(wav)
    return round(len(audio) / SR, 2), marks
for topic in sys.argv[1:]:
    data = load(topic)
    os.makedirs(f'{OUT}/{topic}', exist_ok=True)
    tpath = f'{OUT}/{topic}/timings.json'
    timings = json.load(open(tpath)) if os.path.exists(tpath) else {}
    jobs = [('_intro', [('intro', data['intro'])]), ('_outro', [('pitch', data['outro'])])] + [(sid, [tuple(p) for p in paras]) for sid, paras in data['lessons'].items()]
    for sid, paras in jobs:
        mp3 = f'{OUT}/{topic}/{sid}.mp3'
        if os.path.exists(mp3) and sid in timings: continue
        t0 = time.time()
        dur, marks = render(paras, mp3)
        timings[sid] = {'dur': dur, 'marks': marks}
        json.dump(timings, open(tpath, 'w'), indent=1)
        print(f'{topic}/{sid}: {dur:.0f}s audio in {time.time()-t0:.0f}s', flush=True)
print('ALL DONE', flush=True)
