#!/usr/bin/env python3
"""Synthesize a quiet, original ambient bed for the launch film.

Warm detuned pad chords (Cmaj9 -> Am9 -> Fmaj9 -> G6/9), sparse felt-piano
plucks from the chord tones, and a breath of filtered air. No samples, no
licensing to worry about. Writes public/audio/music.wav (44.1k stereo).

Run:  py -3 scripts/build_music.py
"""
from __future__ import annotations

import json
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TIMELINE = ROOT / "src" / "data" / "timeline.json"
OUT = ROOT / "public" / "audio" / "music.wav"
SR = 44100


def note(name: str) -> float:
    names = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    n, octv = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((names[n] + (octv - 4) * 12 - 9) / 12)


# chords are voiced low-to-high; last three notes are the "melodic" top voices
CHORDS = [
    ["C3", "G3", "B3", "E4", "D4"],       # Cmaj9
    ["A2", "E3", "G3", "B3", "C4"],       # Am9
    ["F2", "C3", "E3", "G3", "A3"],       # Fmaj9
    ["G2", "D3", "E3", "A3", "B3"],       # G6/9
]
SLOT = 7.6          # seconds per chord
PAD_LEN = 9.8       # chord ring-out (2.2s overlap)
ATK, REL = 1.5, 2.2


def smooth_fade(n: int, atk: int, rel: int, total: int) -> np.ndarray:
    env = np.ones(n, dtype=np.float64)
    a = np.minimum(1.0, np.arange(n) / max(1, atk))
    env *= np.sin(a * np.pi / 2) ** 2
    r = np.clip((n - np.arange(n)) / max(1, rel), 0, 1)
    env *= np.sin(r * np.pi / 2) ** 2
    return env


def main() -> None:
    total = json.loads(TIMELINE.read_text())["total"]
    dur = float(total) + 0.2
    N = int(dur * SR)
    rng = np.random.default_rng(7)
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    # ---------------- pad ----------------
    n_chords = int(np.ceil(dur / SLOT)) + 1
    for k in range(n_chords):
        chord = CHORDS[k % len(CHORDS)]
        start = k * SLOT - 0.6
        n = int(PAD_LEN * SR)
        t = np.arange(n) / SR
        env = smooth_fade(n, int(ATK * SR), int(REL * SR), n)
        sL = np.zeros(n, dtype=np.float64)
        sR = np.zeros(n, dtype=np.float64)
        for i, nm in enumerate(chord):
            f = note(nm)
            # two slightly detuned oscillators per note, panned apart
            lfo1 = 1 + 0.10 * np.sin(2 * np.pi * (0.07 + 0.013 * i) * t + rng.uniform(0, 6.28))
            lfo2 = 1 + 0.10 * np.sin(2 * np.pi * (0.06 + 0.011 * i) * t + rng.uniform(0, 6.28))
            vL = np.zeros(n, dtype=np.float64)
            vR = np.zeros(n, dtype=np.float64)
            for h, amp in ((1, 1.0), (2, 0.28), (3, 0.10), (4, 0.04)):
                vL += amp * np.sin(2 * np.pi * f * h * (1 + 0.0011) * t + rng.uniform(0, 6.28))
                vR += amp * np.sin(2 * np.pi * f * h * (1 - 0.0011) * t + rng.uniform(0, 6.28))
            w = 1.0 if i < 2 else 0.72  # top voices a touch softer
            pan = 0.5 + (i - 2) * 0.09
            sL += vL * lfo1 * w * (1 - pan)
            sR += vR * lfo2 * w * pan
            # soft sub octave on the root
            if i == 0:
                sub = 0.34 * np.sin(2 * np.pi * f * 0.5 * t) * (1 + 0.06 * np.sin(2 * np.pi * 0.11 * t))
                sL += sub * 0.5
                sR += sub * 0.5
        a0 = int(round(start * SR))
        if a0 >= N or a0 + n <= 0:
            continue
        b0 = max(0, -a0)
        a0c = max(0, a0)
        a1 = min(N, a0 + n)
        m = a1 - a0c
        L[a0c:a1] += sL[b0 : b0 + m] * env[b0 : b0 + m]
        R[a0c:a1] += sR[b0 : b0 + m] * env[b0 : b0 + m]

    pad_ref = np.sqrt(np.mean((L[SR : SR * 6] ** 2 + R[SR : SR * 6] ** 2) / 2))
    L *= 0.15 / max(1e-9, pad_ref)
    R *= 0.15 / max(1e-9, pad_ref)

    # ---------------- felt-piano plucks ----------------
    plL = np.zeros(N, dtype=np.float64)
    plR = np.zeros(N, dtype=np.float64)
    echoL = np.zeros(N, dtype=np.float64)
    echoR = np.zeros(N, dtype=np.float64)
    pattern = [(0.55, 3, 1.00), (1.75, 4, 0.72), (2.95, 2, 0.62), (4.35, 1, 0.70), (5.65, 3, 0.58), (6.75, 4, 0.5)]
    for k in range(n_chords):
        chord = CHORDS[k % len(CHORDS)]
        start = k * SLOT
        for j, (off, idx, amp) in enumerate(pattern):
            if k % 2 == 1 and j in (2, 5):  # thin out alternate chords so it breathes
                continue
            when = start + off + rng.uniform(-0.045, 0.045)
            if when < 0.5 or when > dur - 1.0:
                continue
            f = note(chord[idx]) * 2  # one octave up: bell-like felt register
            n = int(2.8 * SR)
            tt = np.arange(n) / SR
            sig = np.zeros(n, dtype=np.float64)
            for h in range(1, 7):
                fh = f * h * (1 + 0.0004 * h * h)
                tau = 0.95 + 0.22 * h
                sig += (1.0 / h ** 1.7) * np.exp(-tt / tau) * np.sin(2 * np.pi * fh * tt + rng.uniform(0, 0.5))
            att = np.minimum(1.0, tt / 0.005)
            sig *= att * amp * 0.075
            pan = 0.35 + 0.3 * ((j + k) % 2)
            a0 = int(round(when * SR))
            a1 = min(N, a0 + n)
            seg = sig[: a1 - a0]
            plL[a0:a1] += seg * (1 - pan)
            plR[a0:a1] += seg * pan
            # stereo echo taps
            for delay, g in ((0.42, 0.30), (0.84, 0.12)):
                e0 = int(round((when + delay) * SR))
                e1 = min(N, e0 + n)
                if e0 < N:
                    seg2 = sig[: e1 - e0] * g
                    echoL[e0:e1] += seg2 * (pan * 0.9 + 0.05)
                    echoR[e0:e1] += seg2 * ((1 - pan) * 0.9 + 0.05)

    L += plL + echoL
    R += plR + echoR

    # ---------------- air ----------------
    air = rng.standard_normal(N)
    win = 360
    air = np.convolve(air, np.ones(win) / win, mode="same")
    air = np.convolve(air, np.ones(win) / win, mode="same")
    air *= 0.035 / max(1e-9, np.sqrt(np.mean(air**2)))
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.045 * np.arange(N) / SR + 1.2)
    L += air * mod
    R += np.roll(air, 1731) * mod

    # ---------------- global fades ----------------
    t = np.arange(N) / SR
    master = np.ones(N, dtype=np.float64)
    fin = np.clip(t / 2.2, 0, 1)
    fout = np.clip((dur - t) / 3.4, 0, 1)
    master *= np.sin(fin * np.pi / 2) ** 2 * np.sin(fout * np.pi / 2) ** 2
    L *= master
    R *= master

    # gentle safety normalize (peak -8 dBFS; the mix stage sets final level)
    peak = max(float(np.max(np.abs(L))), float(np.max(np.abs(R))), 1e-9)
    L *= 10 ** (-8 / 20) / peak
    R *= 10 ** (-8 / 20) / peak

    OUT.parent.mkdir(parents=True, exist_ok=True)
    stereo = np.empty(N * 2, dtype="<i2")
    stereo[0::2] = (np.clip(L, -1, 1) * 32767).astype("<i2")
    stereo[1::2] = (np.clip(R, -1, 1) * 32767).astype("<i2")
    with wave.open(str(OUT), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())
    rms = np.sqrt(np.mean((L**2 + R**2) / 2))
    print(f"[music] wrote {OUT} ({dur:.2f}s, rms {20 * np.log10(rms + 1e-9):.1f} dBFS)")


if __name__ == "__main__":
    main()
