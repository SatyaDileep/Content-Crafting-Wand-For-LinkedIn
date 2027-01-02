#!/usr/bin/env python3
"""Mix narration + music with gentle ducking, then loudness-normalize to MP3.

Inputs : public/audio/vo.wav (from build_vo.py), public/audio/music.wav
Outputs: public/audio/launch-audio.mp3 (used by Remotion), out/launch-audio.wav

Run:  py -3 scripts/build_mix.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
NARR = ROOT / "script" / "narration.json"
TIMELINE = ROOT / "src" / "data" / "timeline.json"
VO = ROOT / "public" / "audio" / "vo.wav"
MUSIC = ROOT / "public" / "audio" / "music.wav"
OUT = ROOT / "public" / "audio" / "launch-audio.mp3"
OUT_WAV = ROOT / "out" / "launch-audio.wav"
SR = 44100


def read_wav(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    a = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    a = a.reshape(-1, ch)
    return a, sr


def resample(x: np.ndarray, sr_in: int, sr_out: int) -> np.ndarray:
    if sr_in == sr_out:
        return x
    n_out = int(round(len(x) * sr_out / sr_in))
    xi = np.arange(len(x))
    xo = np.linspace(0, len(x) - 1, n_out)
    return np.interp(xo, xi, x)


def moving_avg(x: np.ndarray, win: int) -> np.ndarray:
    if win <= 1:
        return x
    c = np.cumsum(np.insert(x, 0, 0.0))
    out = (c[win:] - c[:-win]) / win
    pad = np.full(len(x), out[0])
    pad[: len(out)] = out
    return pad


def main() -> None:
    cfg = json.loads(NARR.read_text(encoding="utf-8"))
    total = float(json.loads(TIMELINE.read_text())["total"])
    music_cfg = cfg.get("mix", {})
    music_level = float(music_cfg.get("music", 0.5))
    duck = float(music_cfg.get("duck", 0.62))
    target = float(music_cfg.get("targetLufs", -16))

    n = int(round(total * SR))

    # --- voice: to 44.1k stereo ---
    vo, sr_v = read_wav(VO)
    vox = resample(vo[:, 0], sr_v, SR)
    vox = np.pad(vox, (0, max(0, n - len(vox))))[:n]

    # --- music: pad / trim to length ---
    mu, sr_m = read_wav(MUSIC)
    musL = resample(mu[:, 0], sr_m, SR)
    musR = resample(mu[:, 1], sr_m, SR)
    musL = np.pad(musL, (0, max(0, n - len(musL))))[:n]
    musR = np.pad(musR, (0, max(0, n - len(musR))))[:n]

    # --- ducking envelope: follows voice presence with fast attack / slow release ---
    hop = 441  # 10 ms
    env = np.sqrt(moving_avg(vox**2, 1323))  # ~30 ms rms
    env_b = env[::hop]
    pres = np.clip(env_b / 0.05, 0, 1)
    state = 0.0
    att, rel = 0.55, 0.06  # per 10 ms block
    smoothp = np.empty_like(pres)
    for i, p in enumerate(pres):
        state = state + att * (p - state) if p > state else state + rel * (p - state)
        smoothp[i] = state
    t_b = (np.arange(len(smoothp)) + 0.5) * hop / SR
    smooth = np.interp(np.arange(n) / SR, t_b, smoothp)
    gain = music_level * (1 - duck * smooth)

    L = vox + musL * gain
    R = vox + musR * gain

    # safety peak before ffmpeg loudnorm
    peak = max(float(np.max(np.abs(L))), float(np.max(np.abs(R))), 1e-9)
    if peak > 0.97:
        L *= 0.97 / peak
        R *= 0.97 / peak

    OUT_WAV.parent.mkdir(parents=True, exist_ok=True)
    tmp = ROOT / "out" / "_premaster.wav"
    stereo = np.empty(n * 2, dtype="<i2")
    stereo[0::2] = (np.clip(L, -1, 1) * 32767).astype("<i2")
    stereo[1::2] = (np.clip(R, -1, 1) * 32767).astype("<i2")
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())

    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("ffmpeg not found on PATH")
    cmd = [
        ffmpeg, "-y", "-v", "error", "-i", str(tmp),
        "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "192k", str(OUT),
    ]
    subprocess.run(cmd, check=True)
    shutil.copyfile(tmp, OUT_WAV)
    tmp.unlink(missing_ok=True)

    # report
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration,size", "-of", "default=nw=1", str(OUT)],
        capture_output=True, text=True,
    )
    print(f"[mix] wrote {OUT}")
    print(probe.stdout.strip())
    det = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(OUT_WAV), "-af", "volumedetect", "-vn", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    for line in det.stderr.splitlines():
        if "mean_volume" in line or "max_volume" in line:
            print("  " + line.split("] ")[-1])


if __name__ == "__main__":
    main()
