"""Post-render audio check (video-shotcraft music-beat-sync section 5): find where each music track actually sits in
a rendered trailer by cross-correlating the render's audio with the source tracks, and compare with the plan in
src/timing.ts. Prints the measured offset of each piece in milliseconds and in frames (60 fps).

Run (from trailer/):  PYTHONPATH=<folder with librosa> python scripts/check_sync.py out/draft/iBTD_Trailer_draft.mp4
It extracts the audio with Remotion's bundled ffmpeg.
"""
import os
import subprocess
import sys
import tempfile

import librosa
import numpy as np
from scipy.signal import fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
FFMPEG = os.path.join(HERE, '..', 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe')
AUDIO = os.path.join(HERE, '..', '..', 'public', 'assets', 'audio')
SR = 22050

# Part 2 of the attack music starts here (src/timing.ts ATTACK2.at = 30.75 + 3.855 + 0.05 - 0.0639).
A2 = 30.75 + 3.855 + 0.05 - (51.0839 - 51.02)
# The team-logo card before the opening (src/timing.ts INTRO): every planned time is that much later.
INTRO = 1.0
# (label, file, where it should start in the trailer (s), offset into the file (s), how long to compare (s))
PLAN = [
    ('jingle at 0 s', 'music_startup_jingle.mp3', 0.0, 0.0, 3.0),
    ('title theme (4.05 s start)', 'music_title.mp3', 4.05 + 0.5, 0.5, 6.0),
    ('attack part 1 (track 33 s)', 'music_attack.mp3', 12.0 + 33.0 - 30.0, 33.0, 6.0),
    ('attack part 2 (track 60 s)', 'music_attack.mp3', A2 + 60.0 - 51.02, 60.0, 6.0),
    ('attack part 2 (track 75 s)', 'music_attack.mp3', A2 + 75.0 - 51.02, 75.0, 6.0),
    ('jingle reprise', 'music_startup_jingle.mp3', A2 + 97.97 - 51.02 - 1.022, 0.0, 3.0),
]


def main(video):
    wav = os.path.join(tempfile.gettempdir(), 'ibtd_trailer_check.wav')
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', video, '-vn', '-ac', '1', '-ar', str(SR), wav], check=True)
    mix, _ = librosa.load(wav, sr=SR, mono=True)
    for label, f, at, off, dur in PLAN:
        at += INTRO
        src, _ = librosa.load(os.path.join(AUDIO, f), sr=SR, mono=True, offset=off, duration=dur)
        lo = int(max(0, (at - 0.5)) * SR)
        seg = mix[lo:lo + len(src) + SR]
        # normalized cross-correlation of the onset envelopes is robust to the other sounds in the mix
        a = librosa.onset.onset_strength(y=seg, sr=SR, hop_length=64)
        b = librosa.onset.onset_strength(y=src, sr=SR, hop_length=64)
        c = fftconvolve(a, b[::-1], mode='full')
        lag = (np.argmax(c) - (len(b) - 1)) * 64 / SR
        measured = lo / SR + lag
        err = (measured - at) * 1000
        print(f'{label:34s} planned {at:7.3f} s  measured {measured:7.3f} s  error {err:+6.1f} ms ({err / (1000 / 60):+.2f} frames)')
    # levels of the rendered mix (stereo, full rate): the overall peak and the loudest moments
    st, sr2 = librosa.load(video if video.endswith('.wav') else wav2(video), sr=None, mono=False)
    a = np.abs(st).max(axis=0) if st.ndim > 1 else np.abs(st)
    peak = 20 * np.log10(a.max() + 1e-12)
    print(f'overall peak {peak:+.2f} dBFS at {np.argmax(a) / sr2:.2f} s; samples above -0.1 dBFS: {int((a > 10 ** (-0.1 / 20)).sum())}')
    win = sr2 // 2
    peaks = [(i / sr2, 20 * np.log10(a[i:i + win].max() + 1e-12)) for i in range(0, len(a) - win, win)]
    print('loudest half-seconds:', ', '.join(f'{t:.1f}s {db:+.1f}' for t, db in sorted(peaks, key=lambda x: -x[1])[:8]))


def wav2(video):
    out = os.path.join(tempfile.gettempdir(), 'ibtd_trailer_check_stereo.wav')
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', video, '-vn', out], check=True)
    return out


if __name__ == '__main__':
    main(sys.argv[1])
