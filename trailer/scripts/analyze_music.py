"""Beat analysis of the game's three music tracks (librosa), written to trailer/analysis/beat_data.json.

Method (video-shotcraft references/music-beat-sync.md): librosa beat_track, then a least-squares straight-line fit
t_i = t0 + i*T over the beat times (the tempo scalar alone can be off by a few %), 0.5x / 1x / 2x grid candidates
scored against kick onsets, band envelopes for kick / snare, RMS for the energy curve.

Run:  PYTHONPATH=<folder with librosa> python scripts/analyze_music.py   (from trailer/)
The tracks are read from ../public/assets/audio (the game's files, never changed).
"""
import json
import os
import sys

import librosa
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, '..', '..', 'public', 'assets', 'audio')
OUT = os.path.join(HERE, '..', 'analysis')
TRACKS = ['music_startup_jingle.mp3', 'music_title.mp3', 'music_attack.mp3']


def band_env(y, sr, lo, hi):
    sos = butter(4, [lo, hi], btype='band', fs=sr, output='sos')
    env = librosa.onset.onset_strength(y=sosfilt(sos, y), sr=sr)
    return env, librosa.times_like(env, sr=sr)


def fit_grid(beats):
    i = np.arange(len(beats))
    A = np.vstack([i, np.ones_like(i)]).T
    (T, t0), *_ = np.linalg.lstsq(A, beats, rcond=None)
    res = beats - (t0 + i * T)
    return float(T), float(t0), float(np.abs(res).max())


def score_grid(t0, T, onsets, dur):
    grid = np.arange(t0 % T, dur, T)
    if len(onsets) == 0 or len(grid) == 0:
        return 0.0, 999.0
    d = np.array([np.min(np.abs(onsets - g)) for g in grid])
    return float(np.mean(d < 0.035)), float(np.mean(np.minimum(d, 0.1)) * 1000)


def analyze(name):
    y, sr = librosa.load(os.path.join(AUDIO, name), sr=None, mono=True)
    dur = len(y) / sr
    out = {'file': name, 'sr': sr, 'duration': dur}
    rms = librosa.feature.rms(y=y, hop_length=2048)[0]
    rt = librosa.times_like(rms, sr=sr, hop_length=2048)
    out['rms'] = [[round(float(t), 3), round(float(v), 4)] for t, v in zip(rt, rms)]
    kick_env, kt = band_env(y, sr, 40, 160)
    sn_lo, _ = band_env(y, sr, 150, 500)
    sn_hi, _ = band_env(y, sr, 1000, 3000)
    kicks = librosa.onset.onset_detect(onset_envelope=kick_env, sr=sr, units='time', backtrack=False)
    snare_env = np.minimum(sn_lo / (sn_lo.max() + 1e-9), sn_hi / (sn_hi.max() + 1e-9))
    snares = librosa.onset.onset_detect(onset_envelope=snare_env, sr=sr, units='time')
    allon = librosa.onset.onset_detect(y=y, sr=sr, units='time')
    out['onsets'] = [round(float(t), 4) for t in allon]

    def strength(env, times, t):
        return float(env[np.argmin(np.abs(times - t))])

    out['hits'] = sorted(
        [{'t': round(float(t), 4), 's': round(strength(kick_env, kt, t) / (kick_env.max() + 1e-9), 3), 'k': 'kick'} for t in kicks]
        + [{'t': round(float(t), 4), 's': round(strength(snare_env, kt, t), 3), 'k': 'snare'} for t in snares],
        key=lambda h: h['t'])
    if dur > 8:
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr, tightness=400, units='time')
        T, t0, resmax = fit_grid(beats)
        cands = []
        for mult in (0.5, 1.0, 2.0):
            Tm = T / mult
            match, mean_ms = score_grid(t0, Tm, kicks, dur)
            cands.append({'mult': mult, 'bpm': 60 / Tm, 'match_kick': match, 'mean_abs_ms': mean_ms})
        out.update({'tempo_scalar': float(np.atleast_1d(tempo)[0]), 'bpm': 60 / T, 'T': T, 't0': t0,
                    'fit_residual_max_ms': resmax * 1000, 'beats': [round(float(b), 4) for b in beats],
                    'grid_candidates': cands})
        # 4-second windows of RMS, for the energy structure
        out['sections'] = []
        for s in range(0, int(dur), 4):
            m = (rt >= s) & (rt < s + 4)
            out['sections'].append({'from': s, 'rms_mean': round(float(rms[m].mean()), 4)})
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    data = {}
    for n in TRACKS:
        a = analyze(n)
        data[n] = a
        short = {k: v for k, v in a.items() if k not in ('rms', 'onsets', 'hits', 'beats', 'sections')}
        print(json.dumps(short, indent=1))
    with open(os.path.join(OUT, 'beat_data.json'), 'w') as f:
        json.dump(data, f)


if __name__ == '__main__':
    sys.exit(main())
