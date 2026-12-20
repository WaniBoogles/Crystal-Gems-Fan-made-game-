#!/usr/bin/env python3
"""
Pre-baked Studio Foley SFX Generator for Crystal Gems!
Synthesizes 16 tactile, studio-mastered cartoon foley audio samples using
physical modeling (modal resonant bells, time-varying SVF swept pink/brown noise,
soft-clipped sub-bass punches, FM crystal chimes) and writes them as base64 WAVs
into src/modules/01a-sfx-foley.js.

Format: 16-bit mono PCM @ 22050 Hz, peak-normalized to -1 dB, click-free fades.
"""
from __future__ import annotations

import base64
import io
import json
import math
import wave
from pathlib import Path
import numpy as np

SR = 22050
ROOT = Path(__file__).resolve().parents[1]
OUT_JS = ROOT / "src" / "modules" / "01a-sfx-foley.js"


# ---------------------------------------------------------------------------
# DSP Building Blocks
# ---------------------------------------------------------------------------

def make_time(dur_s: float) -> np.ndarray:
    n = max(1, int(round(dur_s * SR)))
    return np.arange(n, dtype=np.float64) / SR


def soft_clip(x: np.ndarray, drive: float = 1.6) -> np.ndarray:
    if drive <= 0.0:
        return x
    return np.tanh(drive * x) / math.tanh(drive)


def exp_env(t: np.ndarray, attack: float = 0.003, decay: float = 0.1) -> np.ndarray:
    env = np.exp(-t / max(1e-4, decay))
    if attack > 0:
        atk_n = max(1, int(round(attack * SR)))
        if atk_n < len(env):
            ramp = 0.5 * (1.0 - np.cos(np.pi * np.linspace(0.0, 1.0, atk_n)))
            env[:atk_n] *= ramp
    return env


def chirp(f_curve: np.ndarray, phase0: float = 0.0) -> np.ndarray:
    phase = 2.0 * np.pi * np.cumsum(f_curve) / SR + phase0
    return np.sin(phase)


def exp_sweep(n: int, f0: float, f1: float) -> np.ndarray:
    if n <= 1:
        return np.array([f0], dtype=np.float64)
    return f0 * np.power(f1 / f0, np.linspace(0.0, 1.0, n))


def colored_noise(n: int, rng: np.random.Generator, beta: float = 1.0) -> np.ndarray:
    """beta=0 white, beta=1 pink, beta=2 brown."""
    w = rng.standard_normal(n)
    if beta == 0.0:
        return w
    spec = np.fft.rfft(w)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    scale = np.ones_like(freqs)
    mask = freqs > 20.0
    scale[mask] = np.power(freqs[mask] / 20.0, -beta * 0.5)
    scale[~mask] = 0.0
    out = np.fft.irfft(spec * scale, n=n)
    std = np.std(out)
    return out / std if std > 1e-9 else out


def fft_bandpass(x: np.ndarray, low_hz: float, high_hz: float) -> np.ndarray:
    n = len(x)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    mask = np.ones_like(freqs)
    if low_hz > 0:
        # Smooth 1-octave transition below low_hz
        lo_t = low_hz * 0.6
        m_lo = (freqs >= lo_t) & (freqs < low_hz)
        mask[freqs < lo_t] = 0.0
        mask[m_lo] *= 0.5 * (1.0 - np.cos(np.pi * (freqs[m_lo] - lo_t) / max(1.0, low_hz - lo_t)))
    if high_hz < SR * 0.49:
        hi_t = min(SR * 0.49, high_hz * 1.45)
        m_hi = (freqs > high_hz) & (freqs <= hi_t)
        mask[freqs > hi_t] = 0.0
        mask[m_hi] *= 0.5 * (1.0 + np.cos(np.pi * (freqs[m_hi] - high_hz) / max(1.0, hi_t - high_hz)))
    return np.fft.irfft(spec * mask, n=n)


def svf_bandpass(x: np.ndarray, f_curve: np.ndarray, q: float = 1.6) -> np.ndarray:
    """Time-varying Chamberlin State-Variable Bandpass Filter."""
    n = len(x)
    out = np.zeros(n, dtype=np.float64)
    low = 0.0
    band = 0.0
    q_inv = 1.0 / max(0.5, q)
    max_fc = SR * 0.32
    for i in range(n):
        fc = min(max_fc, max(40.0, float(f_curve[i])))
        f = 2.0 * math.sin(math.pi * fc / SR)
        # Two-step oversample for stability & crispness
        inp = float(x[i])
        for _ in range(2):
            low += 0.5 * f * band
            high = inp - low - q_inv * band
            band += 0.5 * f * high
        out[i] = band
    return out


def modal_bell(
    t: np.ndarray,
    partials: list[tuple[float, float, float]],
    fm_depth: float = 0.0,
    fm_ratio: float = 2.0,
    fm_decay: float = 0.025,
    detune_hz: float = 0.0,
) -> np.ndarray:
    """Sum of damped resonant partials (freq_hz, amp, decay_s) with optional mallet FM."""
    y = np.zeros_like(t)
    for idx, (freq, amp, dec) in enumerate(partials):
        env = exp_env(t, attack=0.002, decay=dec)
        if fm_depth > 0.0 and idx < 2:
            mod = fm_depth * np.exp(-t / max(0.004, fm_decay)) * np.sin(2.0 * np.pi * (freq * fm_ratio) * t)
        else:
            mod = 0.0
        sig = np.sin(2.0 * np.pi * freq * t + mod)
        if detune_hz > 0.0 and idx < 2:
            sig = 0.62 * sig + 0.38 * np.sin(2.0 * np.pi * (freq + detune_hz) * t + 0.4)
        y += amp * env * sig
    return y


def add_at(dest: np.ndarray, src: np.ndarray, delay_s: float, gain: float = 1.0) -> None:
    idx = int(round(delay_s * SR))
    if idx >= len(dest):
        return
    avail = min(len(src), len(dest) - idx)
    if avail > 0:
        dest[idx:idx + avail] += gain * src[:avail]


def master_sample(x: np.ndarray, target_db: float = -1.0) -> np.ndarray:
    """DC-remove, gentle anti-aliasing warmth LPF, 3ms fade-in, 10ms fade-out, peak normalize."""
    y = np.asarray(x, dtype=np.float64)
    y = y - np.mean(y)
    # Gentle studio warmth roll-off above 8200 Hz
    y = fft_bandpass(y, 22.0, 8200.0)

    n = len(y)
    fade_in = min(n // 4, int(round(0.003 * SR)))
    fade_out = min(n // 2, int(round(0.010 * SR)))
    if fade_in > 1:
        y[:fade_in] *= 0.5 * (1.0 - np.cos(np.pi * np.linspace(0.0, 1.0, fade_in)))
    if fade_out > 1:
        y[-fade_out:] *= 0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, fade_out)))

    peak = float(np.max(np.abs(y)))
    target_lin = 10.0 ** (target_db / 20.0)
    if peak > 1e-9:
        y = y * (target_lin / peak)
    return np.clip(y, -0.999, 0.999)


def to_wav_b64(samples: np.ndarray) -> str:
    pcm = np.round(samples * 32767.0).astype("<i2")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    return base64.b64encode(buf.getvalue()).decode("ascii")


# ---------------------------------------------------------------------------
# 16 Studio-Mastered Foley Samples
# ---------------------------------------------------------------------------

def gen_hit_light(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.09)
    n = len(t)
    # Body thump 180 -> 75 Hz
    f_body = exp_sweep(n, 180.0, 75.0)
    body = (chirp(f_body) + 0.25 * chirp(f_body * 2.0)) * exp_env(t, 0.002, 0.036)
    # Leather/wood slap transient
    f_slap = exp_sweep(n, 560.0, 195.0)
    slap = chirp(f_slap) * exp_env(t, 0.001, 0.014)
    # Filtered noise crack
    crack = fft_bandpass(colored_noise(n, rng, 0.4), 950.0, 4400.0) * exp_env(t, 0.001, 0.016)
    mix = soft_clip(0.85 * body + 0.45 * slap + 0.52 * crack, drive=1.65)
    return master_sample(mix)


def gen_hit_heavy(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.16)
    n = len(t)
    # Saturated sub-body punch 130 -> 42 Hz
    f_sub = exp_sweep(n, 130.0, 42.0)
    sub = soft_clip(chirp(f_sub) + 0.30 * chirp(f_sub * 1.98), drive=2.2) * exp_env(t, 0.002, 0.078)
    # Layered wood/body crack
    f_mid = exp_sweep(n, 360.0, 110.0)
    mid = chirp(f_mid) * exp_env(t, 0.001, 0.028)
    crack = fft_bandpass(colored_noise(n, rng, 0.7), 620.0, 3600.0) * exp_env(t, 0.001, 0.032)
    # Subtle gem overtone ring
    gem = modal_bell(t, [(880.0, 0.14, 0.075), (1320.0, 0.09, 0.055)], fm_depth=0.5)
    mix = soft_clip(0.95 * sub + 0.42 * mid + 0.55 * crack, drive=1.5) + 0.28 * gem
    return master_sample(mix)


def gen_hit_finisher(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.24)
    n = len(t)
    # Deep sub-drop 145 -> 35 Hz
    f_sub = exp_sweep(n, 145.0, 35.0)
    sub = soft_clip(chirp(f_sub) + 0.25 * chirp(f_sub * 2.0), drive=2.5) * exp_env(t, 0.002, 0.125)
    # Heavy crunch
    crunch = fft_bandpass(colored_noise(n, rng, 1.0), 220.0, 2600.0) * exp_env(t, 0.002, 0.068)
    # Crisp crystal shatter shimmer
    shatter = np.zeros(n, dtype=np.float64)
    shard_specs = [
        (0.000, 1567.98, 0.22, 0.095),
        (0.012, 2093.00, 0.20, 0.085),
        (0.024, 2637.02, 0.17, 0.075),
        (0.038, 3135.96, 0.14, 0.070),
        (0.052, 3951.07, 0.11, 0.060),
    ]
    for delay_s, freq, amp, dec in shard_specs:
        ts = make_time(0.16)
        ping = modal_bell(ts, [(freq, amp, dec), (freq * 1.49, amp * 0.4, dec * 0.6)], fm_depth=1.1, fm_ratio=2.4)
        add_at(shatter, ping, delay_s)
    sparkle_dust = fft_bandpass(colored_noise(n, rng, 0.0), 2600.0, 6800.0) * exp_env(t, 0.005, 0.075)
    mix = soft_clip(1.05 * sub + 0.58 * crunch, drive=1.4) + 0.46 * shatter + 0.16 * sparkle_dust
    return master_sample(mix)


def gen_shield_clang(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.28)
    n = len(t)
    # Iconic Rose Shield modal pink-bell metallic clang
    bell = modal_bell(
        t,
        partials=[
            (440.0, 0.58, 0.165),
            (659.25, 0.26, 0.145),
            (892.0, 0.38, 0.120),
            (1340.0, 0.24, 0.088),
            (2120.0, 0.16, 0.058),
            (2940.0, 0.08, 0.036),
        ],
        fm_depth=1.25,
        fm_ratio=2.03,
        fm_decay=0.022,
        detune_hz=1.8,
    )
    # Resonant shield body strike
    f_body = exp_sweep(n, 210.0, 96.0)
    body = chirp(f_body) * exp_env(t, 0.002, 0.035)
    strike = fft_bandpass(colored_noise(n, rng, 0.3), 1200.0, 4800.0) * exp_env(t, 0.001, 0.012)
    mix = soft_clip(bell + 0.32 * body + 0.28 * strike, drive=1.2)
    return master_sample(mix)


def gen_parry_ring(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.26)
    n = len(t)
    # Pure crystalline major-9th glass ring (E5, B5, F#6, B6)
    chime = modal_bell(
        t,
        partials=[
            (659.25, 0.52, 0.155),
            (987.77, 0.42, 0.138),
            (1479.98, 0.32, 0.112),
            (1975.53, 0.24, 0.090),
            (2959.96, 0.11, 0.055),
        ],
        fm_depth=0.95,
        fm_ratio=2.0,
        fm_decay=0.016,
        detune_hz=1.4,
    )
    # Tactile parry snap + brief sub-impact
    sub = chirp(exp_sweep(n, 160.0, 62.0)) * exp_env(t, 0.002, 0.038)
    ping_hit = fft_bandpass(colored_noise(n, rng, 0.0), 2200.0, 5800.0) * exp_env(t, 0.001, 0.009)
    mix = chime + 0.36 * sub + 0.22 * ping_hit
    return master_sample(mix)


def gen_bubble_pop(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.09)
    n = len(t)
    # Fast upward-swept hollow cavity blip
    u = np.linspace(0.0, 1.0, n)
    f_curve = 230.0 + 720.0 * np.power(np.minimum(1.0, u / 0.45), 1.4) * np.exp(-np.maximum(0.0, u - 0.45) * 1.1)
    blip = (chirp(f_curve) + 0.18 * chirp(f_curve * 2.0)) * exp_env(t, 0.002, 0.030)
    # Crisp tiny water-film snap at ~18ms
    snap = np.zeros(n, dtype=np.float64)
    ts = make_time(0.025)
    s_burst = fft_bandpass(colored_noise(len(ts), rng, 0.0), 1800.0, 5400.0) * exp_env(ts, 0.001, 0.006)
    add_at(snap, s_burst, 0.016, gain=0.65)
    mix = 0.90 * blip + snap
    return master_sample(mix)


def gen_whoosh_light(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.11)
    n = len(t)
    u = np.linspace(0.0, 1.0, n)
    # Bandpass-swept pink noise 450 -> 1600 -> 600 Hz
    f_curve = np.where(u < 0.42, 450.0 + (1600.0 - 450.0) * (u / 0.42), 1600.0 - (1600.0 - 600.0) * ((u - 0.42) / 0.58))
    pink = colored_noise(n, rng, 1.0)
    air = svf_bandpass(pink, f_curve, q=1.75)
    arch = np.sin(np.pi * np.power(u, 0.78)) ** 1.35
    # Subtle airy whistle body
    whistle = chirp(exp_sweep(n, 520.0, 230.0)) * arch * 0.14
    mix = air * arch + whistle
    return master_sample(mix)


def gen_whoosh_heavy(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.17)
    n = len(t)
    u = np.linspace(0.0, 1.0, n)
    # Low-mid swept noise 240 -> 950 -> 320 Hz
    f_lo = np.where(u < 0.40, 240.0 + (950.0 - 240.0) * (u / 0.40), 950.0 - (950.0 - 320.0) * ((u - 0.40) / 0.60))
    f_hi = np.where(u < 0.45, 700.0 + (1750.0 - 700.0) * (u / 0.45), 1750.0 - (1750.0 - 520.0) * ((u - 0.45) / 0.55))
    pink = colored_noise(n, rng, 1.2)
    body_air = svf_bandpass(pink, f_lo, q=1.6)
    tail_air = svf_bandpass(colored_noise(n, rng, 0.8), f_hi, q=1.5)
    arch = np.sin(np.pi * np.power(u, 0.72)) ** 1.25
    rumble = chirp(exp_sweep(n, 185.0, 78.0)) * arch * 0.24
    mix = soft_clip((0.85 * body_air + 0.35 * tail_air) * arch + rumble, drive=1.3)
    return master_sample(mix)


def gen_jump_soft(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.09)
    n = len(t)
    u = np.linspace(0.0, 1.0, n)
    # Springy upward cartoon hop 180 -> 420 Hz
    f_hop = exp_sweep(n, 180.0, 420.0)
    hop = (0.78 * chirp(f_hop) + 0.22 * chirp(f_hop * 1.5)) * exp_env(t, 0.004, 0.048)
    # Soft rising breath air
    f_air = 420.0 + 980.0 * u
    air = svf_bandpass(colored_noise(n, rng, 1.0), f_air, q=1.6) * np.sin(np.pi * u) * 0.32
    # Light sneaker tap at start
    tap = chirp(exp_sweep(n, 165.0, 82.0)) * exp_env(t, 0.001, 0.012) * 0.40
    mix = hop + air + tap
    return master_sample(mix)


def gen_land_thud(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.08)
    n = len(t)
    # Damped membrane thud 125 -> 48 Hz
    f_thud = exp_sweep(n, 125.0, 48.0)
    thud = soft_clip(chirp(f_thud) + 0.22 * chirp(f_thud * 2.0), drive=1.55) * exp_env(t, 0.002, 0.032)
    # Brief sneaker/gravel grit
    grit = fft_bandpass(colored_noise(n, rng, 1.3), 320.0, 1900.0) * exp_env(t, 0.001, 0.018)
    mix = 0.92 * thud + 0.38 * grit
    return master_sample(mix)


def gen_warp_chime(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.42)
    n = len(t)
    u = np.linspace(0.0, 1.0, n)
    # Iconic Steven Universe Crystal Warp Pad harmonic shimmer chord
    notes = [261.63, 329.63, 392.00, 523.25, 659.25, 1046.50]
    mix = np.zeros(n, dtype=np.float64)
    for i, freq in enumerate(notes):
        delay = i * 0.024
        rem = 0.42 - delay
        if rem <= 0.03:
            continue
        tn = make_time(rem)
        amp = 0.38 if i < 4 else (0.28 if i == 4 else 0.16)
        tone = modal_bell(
            tn,
            partials=[(freq, amp, 0.22), (freq * 2.0, amp * 0.24, 0.14)],
            fm_depth=0.45,
            fm_ratio=2.0,
            fm_decay=0.025,
            detune_hz=2.2,
        )
        # Gentle swell envelope
        swell = np.minimum(1.0, tn / 0.025)
        add_at(mix, tone * swell, delay)
    # Shimmering upward air wash
    f_wash = 550.0 + 2100.0 * np.power(u, 1.1)
    wash = svf_bandpass(colored_noise(n, rng, 0.9), f_wash, q=1.5) * np.sin(np.pi * u) * 0.18
    return master_sample(mix + wash)


def gen_crystal_spark(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.18)
    n = len(t)
    mix = np.zeros(n, dtype=np.float64)
    pings = [
        (0.000, 783.99, 0.55, 0.075),
        (0.032, 1046.50, 0.65, 0.085),
        (0.066, 1567.98, 0.72, 0.095),
    ]
    for delay_s, freq, amp, dec in pings:
        tp = make_time(max(0.04, 0.18 - delay_s))
        bell = modal_bell(
            tp,
            partials=[(freq, amp, dec), (freq * 2.0, amp * 0.28, dec * 0.65), (freq * 3.01, amp * 0.12, dec * 0.4)],
            fm_depth=0.75,
            fm_ratio=2.0,
            fm_decay=0.014,
            detune_hz=1.2,
        )
        add_at(mix, bell, delay_s)
    glint = fft_bandpass(colored_noise(n, rng, 0.0), 2800.0, 6500.0) * exp_env(t, 0.003, 0.045) * 0.08
    return master_sample(mix + glint)


def gen_countdown_tick(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.12)
    n = len(t)
    # Clean studio woodblock / crystal-drum beat
    f_wood = exp_sweep(n, 445.0, 345.0)
    wood = (chirp(f_wood) + 0.30 * chirp(f_wood * 2.02)) * exp_env(t, 0.002, 0.042)
    chest = chirp(exp_sweep(n, 118.0, 62.0)) * exp_env(t, 0.002, 0.052)
    mallet = fft_bandpass(colored_noise(n, rng, 0.4), 1000.0, 3800.0) * exp_env(t, 0.001, 0.009)
    mix = soft_clip(0.72 * wood + 0.58 * chest + 0.26 * mallet, drive=1.25)
    return master_sample(mix)


def gen_countdown_boom(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.48)
    n = len(t)
    # Deep cinematic sub-bass BOOM 105 -> 34 Hz
    f_sub = exp_sweep(n, 105.0, 34.0)
    sub = soft_clip(chirp(f_sub) + 0.28 * chirp(f_sub * 2.0), drive=2.3) * exp_env(t, 0.003, 0.255)
    # Crisp transient kick punch
    kick = chirp(exp_sweep(n, 215.0, 56.0)) * exp_env(t, 0.002, 0.055)
    snap = fft_bandpass(colored_noise(n, rng, 0.8), 350.0, 2200.0) * exp_env(t, 0.002, 0.042)
    # Warm crystal overtone tail
    tail = np.zeros(n, dtype=np.float64)
    tt = make_time(0.44)
    chord = modal_bell(
        tt,
        partials=[
            (261.63, 0.22, 0.24),
            (392.00, 0.20, 0.22),
            (523.25, 0.22, 0.21),
            (659.25, 0.16, 0.19),
        ],
        fm_depth=0.4,
        detune_hz=1.5,
    )
    swell = np.minimum(1.0, tt / 0.03)
    add_at(tail, chord * swell, 0.032, gain=0.45)
    mix = soft_clip(1.05 * sub + 0.55 * kick + 0.36 * snap, drive=1.35) + tail
    return master_sample(mix)


def gen_gem_poof(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.26)
    n = len(t)
    # Brief airy puff/pop
    puff_body = chirp(exp_sweep(n, 155.0, 56.0)) * exp_env(t, 0.002, 0.052)
    puff_air = fft_bandpass(colored_noise(n, rng, 1.2), 260.0, 1450.0) * exp_env(t, 0.004, 0.075)
    # Soft descending crystalline dust shimmer
    shimmer = np.zeros(n, dtype=np.float64)
    desc = [
        (0.015, 1318.51, 0.30, 0.085),
        (0.042, 1046.50, 0.28, 0.090),
        (0.072, 880.00, 0.26, 0.095),
        (0.105, 659.25, 0.24, 0.105),
        (0.138, 523.25, 0.20, 0.100),
    ]
    for delay_s, freq, amp, dec in desc:
        td = make_time(max(0.04, 0.26 - delay_s))
        note = modal_bell(td, [(freq, amp, dec), (freq * 2.0, amp * 0.2, dec * 0.5)], fm_depth=0.35)
        add_at(shimmer, note, delay_s)
    dust = fft_bandpass(colored_noise(n, rng, 0.2), 2000.0, 5200.0) * exp_env(t, 0.012, 0.095) * 0.15
    mix = 0.65 * puff_body + 0.55 * puff_air + 0.58 * shimmer + dust
    return master_sample(mix)


def gen_menu_tap(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.075)
    n = len(t)
    # Soft, warm wooden-marimba UI tap: low fundamentals only (no bright partials, no high click)
    gem = modal_bell(
        t,
        partials=[
            (261.63, 0.80, 0.040),
            (392.00, 0.34, 0.028),
            (523.25, 0.10, 0.018),
        ],
        fm_depth=0.10,
        fm_ratio=2.0,
        fm_decay=0.010,
    )
    thump = fft_bandpass(colored_noise(n, rng, 0.8), 160.0, 700.0) * exp_env(t, 0.002, 0.012) * 0.10
    return master_sample(gem + thump)


def gen_menu_bloop(rng: np.random.Generator) -> np.ndarray:
    t = make_time(0.065)
    n = len(t)
    # Pure, velvety rounded water-drop / marimba dot: 290 -> 360 Hz sine + tiny 580 Hz harmonic, zero noise click
    f_curve = exp_sweep(n, 290.0, 360.0)
    env = exp_env(t, attack=0.006, decay=0.042)
    tone = (chirp(f_curve) + 0.12 * np.sin(2.0 * np.pi * 580.0 * t)) * env
    # Keep spectrum strictly below 900 Hz (roll-off ends before 900 Hz)
    tone = fft_bandpass(tone, 22.0, 620.0)
    return master_sample(tone)


GENERATORS = [
    ("hitLight", gen_hit_light),
    ("hitHeavy", gen_hit_heavy),
    ("hitFinisher", gen_hit_finisher),
    ("shieldClang", gen_shield_clang),
    ("parryRing", gen_parry_ring),
    ("bubblePop", gen_bubble_pop),
    ("whooshLight", gen_whoosh_light),
    ("whooshHeavy", gen_whoosh_heavy),
    ("jumpSoft", gen_jump_soft),
    ("landThud", gen_land_thud),
    ("warpChime", gen_warp_chime),
    ("crystalSpark", gen_crystal_spark),
    ("countdownTick", gen_countdown_tick),
    ("countdownBoom", gen_countdown_boom),
    ("gemPoof", gen_gem_poof),
    ("menuTap", gen_menu_tap),
    ("menuBloop", gen_menu_bloop),
]


def main() -> int:
    rng = np.random.default_rng(20260714)
    payload: dict[str, str] = {}
    stats: list[tuple[str, float, int]] = []

    for name, fn in GENERATORS:
        samples = fn(rng)
        b64 = to_wav_b64(samples)
        payload[name] = b64
        stats.append((name, len(samples) / SR, len(b64)))

    js_lines = [
        "// Auto-generated by tools/generate_foley_sfx.py — 16 pre-baked studio foley SFX (22050 Hz, 16-bit mono PCM WAV)",
        "const FOLEY_SFX_B64 = " + json.dumps(payload, separators=(",", ":")) + ";",
        "if (typeof window !== 'undefined') window.FOLEY_SFX_B64 = FOLEY_SFX_B64;",
        "",
    ]
    OUT_JS.write_text("\n".join(js_lines), encoding="utf-8")

    total_bytes = OUT_JS.stat().st_size
    print(f"Wrote {OUT_JS.relative_to(ROOT)} ({total_bytes:,} bytes / {total_bytes / 1024:.1f} KB)")
    for name, dur, b64_len in stats:
        print(f"  - {name:15s}  {dur:5.2f}s  {b64_len / 1024:5.1f} KB b64")
    if total_bytes >= 240 * 1024:
        print(f"WARNING: payload ({total_bytes / 1024:.1f} KB) exceeded 240 KB budget!")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
