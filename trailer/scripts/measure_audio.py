"""Measure every sound the trailer uses (public/game/audio): exact duration (from the decoded file), the onset of
its first hit, its peak level and the time its sound really ends (last moment above -50 dBFS). Writes
src/audioMeta.json, which src/sfx.ts reads so every cue lasts the full file and lines up on its onset.

Run (from trailer/, after npm run assets):  PYTHONPATH=<folder with librosa> python scripts/measure_audio.py
"""
import json
import os

import librosa
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'public', 'game', 'audio')
out = {}
for name in sorted(os.listdir(SRC)):
    if not name.endswith(('.mp3', '.ogg')):
        continue
    y, sr = librosa.load(os.path.join(SRC, name), sr=None, mono=False)
    mono = y if y.ndim == 1 else y.mean(axis=0)
    a = np.abs(y if y.ndim == 1 else y.max(axis=0))
    dur = len(mono) / sr
    r = librosa.feature.rms(y=mono, frame_length=1024, hop_length=256)[0]
    t = librosa.times_like(r, sr=sr, hop_length=256)
    onset = float(t[np.argmax(r > 0.1 * r.max())])
    loud = np.where(a > 10 ** (-50 / 20))[0]
    end = float(loud[-1] / sr) if len(loud) else dur
    # loudness while it sounds: RMS over the 50 ms frames within 30 dB of its loudest frame
    rr = librosa.feature.rms(y=mono, frame_length=2205 if sr == 44100 else 2048, hop_length=1102 if sr == 44100 else 1024)[0]
    act = rr[rr > rr.max() * 10 ** (-30 / 20)]
    active = float(20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-12))
    out[name] = {'duration': round(dur, 4), 'onset': round(onset, 4), 'peakDb': round(float(20 * np.log10(a.max() + 1e-12)), 2), 'soundEnd': round(end, 4), 'activeRmsDb': round(active, 2)}
with open(os.path.join(HERE, '..', 'src', 'audioMeta.json'), 'w') as fh:
    json.dump(out, fh, indent=1)
for k, v in out.items():
    print(f'{k:34s} {v}')
