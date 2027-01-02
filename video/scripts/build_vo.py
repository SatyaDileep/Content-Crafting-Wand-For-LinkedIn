#!/usr/bin/env python3
"""Build the narration track + timeline for the launch film from the real voice recording.

Every sentence in script/narration.json is cut from the recording (script/voice/Voice.mp3)
by source windows `src: [[in, out], ...]` (seconds in the raw recording):
  - each window is trimmed to speech using an RMS gate (`trimDb`), then any internal
    pause longer than `pauseMax` is shortened to `compressTo`;
  - multiple windows of one sentence are joined with `innerGap` of silence;
  - the sentence is RMS-matched and peak-limited.
Then scenes are packed into the timeline with lead / gap / tail breathing room, and we write:
  - src/data/timeline.json
  - public/audio/vo.wav
  - out/launch.srt

The repeated take around 2:13-2:38 of the raw recording is simply never referenced by any
`src` window, so it is cut from the film.

Run:  py -3 scripts/build_vo.py
"""
from __future__ import annotations

import json
import math
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "script" / "narration.json"
AUDIO_DIR = ROOT / "public" / "audio"
TIMELINE = ROOT / "src" / "data" / "timeline.json"
OUT_DIR = ROOT / "out"
SR = 48000


def read_wav(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as w:
        ch, sw, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = w.readframes(n)
    if sw != 2:
        raise SystemExit(f"unexpected sample width {sw} in {path}")
    a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    return a, sr


def write_wav(path: Path, a: np.ndarray, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())


def decode_source(recording: dict) -> np.ndarray:
    """Decode the recording to mono 48 kHz PCM via ffmpeg (cached under out/)."""
    src = (ROOT / recording["file"]).resolve()
    if not src.exists():
        raise SystemExit(f"recording missing: {src}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    wav = OUT_DIR / "voice-source.wav"
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(src), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav)]
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode != 0 or not wav.exists():
        raise SystemExit("ffmpeg failed to decode recording: " + p.stderr.decode(errors="replace")[-600:])
    a, sr = read_wav(wav)
    if sr != SR:
        raise SystemExit(f"unexpected source sample rate {sr}")
    return a


def speech_runs(seg: np.ndarray, cfg: dict) -> list[tuple[int, int]]:
    """Sample ranges [start, end) of voiced chunks, bridging short pauses."""
    n = len(seg)
    hop = max(1, int(0.01 * SR))
    win = max(hop, int(0.02 * SR))
    if n == 0:
        return []
    cs = np.concatenate([[0.0], np.cumsum(seg.astype(np.float64) ** 2)])
    starts = np.arange(0, n, hop)
    ends = np.minimum(n, starts + win)
    rms = np.sqrt(np.maximum(0.0, (cs[ends] - cs[starts]) / np.maximum(1, ends - starts)))
    active = 20 * np.log10(rms + 1e-9) > float(cfg["trimDb"])

    raw: list[tuple[int, int]] = []
    i = 0
    nf = len(active)
    while i < nf:
        if not active[i]:
            i += 1
            continue
        j = i
        while j + 1 < nf and active[j + 1]:
            j += 1
        raw.append((int(starts[i]), min(n, int(starts[j]) + win)))
        i = j + 1

    merge_gap = float(cfg["mergeGap"]) * SR
    merged: list[tuple[int, int]] = []
    for s, e in raw:
        if merged and s - merged[-1][1] <= merge_gap:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
        else:
            merged.append((s, e))
    min_run = int(0.07 * SR)
    return [(s, e) for s, e in merged if e - s >= min_run]


def cut_window(a: np.ndarray, lo: float, hi: float, cfg: dict) -> np.ndarray:
    i0 = max(0, int(round(lo * SR)))
    i1 = min(len(a), int(round(hi * SR)))
    seg = a[i0:i1].astype(np.float32)
    if len(seg) == 0:
        return seg
    runs = speech_runs(seg, cfg)
    if not runs:
        print(f"  [warn] no speech found in window {lo:.2f}-{hi:.2f}s", file=sys.stderr)
        return np.zeros(0, dtype=np.float32)

    pad_in, pad_out = float(cfg["padIn"]), float(cfg["padOut"])
    pause_max = float(cfg["pauseMax"])
    compress_to = float(cfg["compressTo"])
    # Near the gate a soft consonant can sit at -38 dB; keep a little raw room tone
    # around inner chunk edges so we never clip word tails, then compensate in the gap.
    inner_pad = float(cfg.get("innerPad", 0.05))

    def edge_ext(gap_s: float) -> float:
        return min(inner_pad, max(0.0, gap_s) / 2)

    pieces: list[np.ndarray] = []
    for k, (s, e) in enumerate(runs):
        prev_gap = (s - runs[k - 1][1]) / SR if k > 0 else 0.0
        next_gap = (runs[k + 1][0] - e) / SR if k < len(runs) - 1 else 0.0
        lead = pad_in if k == 0 else edge_ext(prev_gap)
        trail = pad_out if k == len(runs) - 1 else edge_ext(next_gap)
        a0 = max(0, s - int(round(lead * SR)))
        a1 = min(len(seg), e + int(round(trail * SR)))
        piece = seg[a0:a1].copy()
        mf = min(len(piece) // 2, int(0.012 * SR))
        if mf > 1:
            ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, mf, dtype=np.float32))
            piece[:mf] *= ramp
            piece[-mf:] *= ramp[::-1]
        pieces.append(piece)
        if k < len(runs) - 1:
            ext = edge_ext(next_gap)
            if next_gap > pause_max:
                sil = max(0.08, compress_to - 2 * ext)
            else:
                sil = max(0.0, next_gap - 2 * ext)
            pieces.append(np.zeros(int(round(sil * SR)), dtype=np.float32))
    return np.concatenate(pieces)


def build_sentence(a: np.ndarray, sent: dict, cfg: dict) -> np.ndarray:
    windows = sent.get("src")
    if not windows:
        raise SystemExit(f"sentence has no src windows: {sent.get('text')!r}")
    inner = np.zeros(int(round(float(cfg["innerGap"]) * SR)), dtype=np.float32)
    parts: list[np.ndarray] = []
    for k, (lo, hi) in enumerate(windows):
        piece = cut_window(a, float(lo), float(hi), cfg)
        if k > 0:
            parts.append(inner)
        parts.append(piece)
    cue = np.concatenate(parts) if parts else np.zeros(0, dtype=np.float32)
    if len(cue) == 0:
        raise SystemExit(f"empty sentence: {sent.get('text')!r}")

    # edge fades (raised cosine for click-free transitions)
    fi, fo = min(len(cue) // 2, int(float(cfg["fadeIn"]) * SR)), min(len(cue) // 2, int(float(cfg["fadeOut"]) * SR))
    if fi > 1:
        cue[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi, dtype=np.float32))
    if fo > 1:
        cue[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo, dtype=np.float32))

    # RMS match + peak limit
    rms = float(np.sqrt(np.mean(cue.astype(np.float64) ** 2))) or 1e-6
    gain = (10 ** (float(cfg["rmsTarget"]) / 20)) / rms
    cue = cue * gain
    lim = 10 ** (float(cfg["peakLimit"]) / 20)
    pk = float(np.max(np.abs(cue))) if len(cue) else 0.0
    if pk > lim:
        cue *= lim / pk
    return cue.astype(np.float32)


def fmt_srt(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main() -> None:
    cfg = json.loads(SCRIPT.read_text(encoding="utf-8"))
    rec = cfg["recording"]
    a = decode_source(rec)
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    gap_default = float(rec.get("gap", 0.32))
    tempo = float(rec.get("tempo", 1.0))
    scenes_out = []
    cues: dict[str, np.ndarray] = {}
    t_abs = 0.0
    srt: list[tuple[float, float, str]] = []

    for s_i, sc in enumerate(cfg["scenes"]):
        sid = sc["id"]
        lead, tail = float(sc.get("lead", 0.45)), float(sc.get("tail", 0.6))
        sents = sc["sentences"]
        t = lead
        sents_out = []
        for j, sent in enumerate(sents):
            text = sent["text"]
            cue = build_sentence(a, sent, rec)
            key = f"{sid}-{j + 1:02d}"
            cues[key] = cue
            dur = len(cue) / SR
            sents_out.append({"i": j, "text": text, "start": round(t, 3), "end": round(t + dur, 3)})
            t += dur
            if j < len(sents) - 1:
                t += float(sent.get("gapAfter", gap_default))
        dur_scene = t + tail
        scene = {
            "id": sid,
            "index": s_i,
            "start": round(t_abs, 3),
            "duration": round(dur_scene, 3),
            "end": round(t_abs + dur_scene, 3),
            "sentences": sents_out,
        }
        scenes_out.append(scene)

        for k, s in enumerate(sents_out):
            a0 = t_abs + s["start"]
            a1 = t_abs + s["end"] + 0.12
            srt.append((a0, a1, s["text"]))
            print(
                f"  {sid}-{k + 1:02d}  {s['start']:6.2f}-{s['end']:6.2f}  ({s['end'] - s['start']:4.2f}s)  {s['text']}"
            )
        t_abs += dur_scene
        print(f"[{sid}] scene {scene['start']:6.2f} -> {scene['end']:6.2f}  ({dur_scene:.2f}s)")

    total_raw = round(t_abs, 3)

    # full VO track on the (pre-tempo) absolute timeline
    n_total = int(math.ceil(total_raw * SR))
    vo = np.zeros(n_total, dtype=np.float32)
    for sc in scenes_out:
        for k, s in enumerate(sc["sentences"]):
            raw = cues[f"{sc['id']}-{k + 1:02d}"]
            a0 = int(round((sc["start"] + s["start"]) * SR))
            a1 = min(n_total, a0 + len(raw))
            vo[a0:a1] += raw[: a1 - a0]
    pk = max(1e-6, float(np.max(np.abs(vo))))
    vo *= 10 ** (-1.0 / 20) / pk
    write_wav(AUDIO_DIR / "vo.wav", vo)

    total = total_raw
    if abs(tempo - 1.0) > 1e-6:
        # pitch-preserving pace-up on the finished VO; every clock in the film scales with it
        fast = AUDIO_DIR / "_vo_fast.wav"
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(AUDIO_DIR / "vo.wav"),
               "-filter:a", f"atempo={tempo:.5f}", "-c:a", "pcm_s16le", str(fast)]
        p = subprocess.run(cmd, capture_output=True)
        if p.returncode != 0 or not fast.exists():
            raise SystemExit("ffmpeg atempo failed: " + p.stderr.decode(errors="replace")[-400:])
        fast.replace(AUDIO_DIR / "vo.wav")
        scale = 1.0 / tempo
        for sc in scenes_out:
            sc["start"] = round(sc["start"] * scale, 3)
            sc["duration"] = round(sc["duration"] * scale, 3)
            sc["end"] = round(sc["end"] * scale, 3)
            for s in sc["sentences"]:
                s["start"] = round(s["start"] * scale, 3)
                s["end"] = round(s["end"] * scale, 3)
        with wave.open(str(AUDIO_DIR / "vo.wav"), "rb") as w:
            total = round(w.getnframes() / w.getframerate(), 3)
        srt = [(a0 * scale, a1 * scale, text) for a0, a1, text in srt]

    timeline = {"fps": 30, "sampleRate": SR, "total": total, "scenes": scenes_out}
    TIMELINE.parent.mkdir(parents=True, exist_ok=True)
    TIMELINE.write_text(json.dumps(timeline, indent=2), encoding="utf-8")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    srt_text = [f"{i + 1}\n{fmt_srt(a0)} --> {fmt_srt(a1)}\n{text}\n" for i, (a0, a1, text) in enumerate(srt)]
    (OUT_DIR / "launch.srt").write_text("\n".join(srt_text), encoding="utf-8")

    speech = sum(s["end"] - s["start"] for sc in scenes_out for s in sc["sentences"])
    print(f"\n[vo] total {total:.2f}s  speech {speech:.2f}s  ({len(srt)} captions)  tempo {tempo:.2f}x")
    for sc in scenes_out:
        print(f"  {sc['start']:6.2f} -> {sc['end']:6.2f}  {sc['id']:<9} dur {sc['duration']:5.2f}")


if __name__ == "__main__":
    sys.exit(main())
