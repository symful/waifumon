"""Render and check the original Kaldera OST. Requires Python, NumPy and SoundFile.

Run from any directory: python scripts/audio/render_kaldera_ost.py
Notes, bass, percussion, instrument spectra and room reflections are synthesized here.
"""
import argparse
import hashlib
import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf

from kaldera_scores import SCORES


PUBLIC = Path(__file__).resolve().parents[2] / "public"
RATE = 32_000
TAU = 2 * np.pi
SCALES = {
    "major": (0, 2, 4, 5, 7, 9, 11),
    "lydian": (0, 2, 4, 6, 7, 9, 11),
    "dorian": (0, 2, 3, 5, 7, 9, 10),
    "minor": (0, 2, 3, 5, 7, 8, 10),
    "phrygian": (0, 1, 3, 5, 7, 8, 10),
    "mixolydian": (0, 2, 4, 5, 7, 9, 10),
    "pentMajor": (0, 2, 4, 7, 9),
}

# Attack, natural decay, sustained fraction, release, vibrato depth and harmonic amplitudes.
VOICES = {
    "reed": (.025, .42, .62, .10, .0023, [1, .31, .34, .08, .10]),
    "flute": (.040, .42, .68, .11, .0028, [1, .22, .055, .035]),
    "panpipe": (.026, .28, .47, .10, .0032, [1, .17, .21, .032, .012]),
    "horn": (.045, .50, .69, .13, .0012, [1, .57, .29, .12, .06]),
    "brass": (.020, .35, .62, .11, .0018, [.86, .72, .44, .23, .15, .09]),
    "shawm": (.019, .30, .52, .09, .0026, [1, .18, .52, .08, .18, .04, .07]),
    "string": (.105, .55, .64, .23, .0016, [.82, .45, .28, .19, .13, .10]),
    "hollow": (.140, .72, .60, .28, .0008, [1, .045, .36, .016, .08]),
    "bass": (.010, .33, .36, .065, 0, [1, .30, .11, .052]),
    "bass-pick": (.004, .21, .34, .04, 0, [1, .43, .21, .08, .035]),
    "pulse": (.008, .24, .48, .067, .0014, [.94, .41, .10, -.12, -.12, -.035, .045]),
    "pluck": (.007, .15, .07, .10, 0, [1, .47, .28, .09, .04]),
    "mandolin": (.006, .21, .06, .14, .0003, [.9, .60, .27, .14, .17, .048]),
    "guitar": (.009, .27, .065, .16, 0, [1, .42, .17, .20, .075, .04]),
    "harp": (.015, .44, .09, .20, 0, [1, .23, .10, .06]),
    "felt": (.012, .50, .08, .23, .0003, [1, .44, .20, .09, .04]),
    "glass": (.135, .65, .42, .33, .0007, [1, .13, .11, .065]),
    "marimba": (.006, .19, .025, .11, 0, [1, .06, .025]),
    "clay": (.012, .27, .09, .14, .0007, [1, .35, .105, .052]),
    "vibra": (.007, .57, .08, .27, .0005, [1, .085, .02]),
    "celesta": (.006, .43, .055, .25, 0, [1, .21, .05]),
    "cavebell": (.015, .67, .14, .38, 0, [1, .04, .10]),
    "metal": (.008, .24, .10, .13, 0, [1, .24, .065]),
}

# Eighth-note drum scores. The three rows are kick, snare/rim and shaker/hat.
DRUMS = {
    "overture":   ("x.....x.", "....x...", "..x...x."),
    "market":     ("x..x..x.", "..r...r.", ".s.s.s.s"),
    "waltz":      ("x.....", "..r...", "....s."),
    "sailing":    ("x..x..", "....r.", ".s..s."),
    "canopy":     ("x....x", "...r..", ".s..s."),
    "trek":       ("x...x..x", "..r...r.", "s.s..s.s"),
    "parlor":     ("......", "..r...", "......"),
    "procession": ("x...x.x.", "..x...x.", "s.s.s.ss"),
    "grotto":     ("x.......", "......r.", "........"),
    "snow":       ("......", "......", ".....s"),
    "furnace":    ("x....x..x.", "...r...r..", ".s....s..."),
    "prism":      ("x.....", ".....r", "..s..."),
    "breaks":     ("x..xx..x", "..x...x.", "xsxssxxs"),
    "surge":      ("x..x.x", "..r..x", "sxssxs"),
    "climb":      ("x..x..x..x", "..x....x..", "xsxssxsxss"),
    "quarry":     ("xx..x..x", "...x..x.", "x.ss..xs"),
    "shards":     ("x.x..x", "...x..", "xsxsxs"),
    "hammer":     ("x..xxx.x", "..x...x.", "xsssxsxs"),
    "refraction": ("x.x..x.x", "...x..x.", "sxxsxssx"),
    "rival":      ("x.xx..x.", "..x...x.", "xsxsxsss"),
    "final":      ("xx..x.xx", "..x...x.", "xsxsxxxs"),
}
QUIET = {"grotto", "snow", "prism", "waltz", "parlor"}
MALLETS = {"marimba": (3.98, .39), "celesta": (2.72, .34), "vibra": (3.02, .22),
           "cavebell": (1.51, .32), "clay": (2.42, .21), "metal": (2.38, .38),
           "glass": (2.01, .12)}


def stable_seed(text):
    return int.from_bytes(hashlib.sha256(text.encode()).digest()[:4], "little")


@lru_cache(maxsize=600)
def note(voice, pitch, milliseconds):
    attack, decay, sustain, release, wobble, weights = VOICES[voice]
    hold = milliseconds / 1000
    t = np.arange(round((hold + release) * RATE), dtype=np.float64) / RATE
    hz = 440 * 2 ** ((pitch - 69) / 12)
    phase = TAU * hz * t
    if wobble:
        phase += hz * wobble / 5.3 * np.sin(TAU * 5.3 * t) * np.minimum(t / .13, 1)
    # The upper partials fade earlier, a simple model of a changing acoustic tone.
    sound = np.zeros(len(t))
    for partial, level in enumerate(weights, 1):
        if hz * partial >= RATE * .45:
            break
        brightness = .67 + .33 * np.exp(-t * (partial - 1) * 4.)
        sound += level * np.sin(partial * phase) * brightness
    if voice in MALLETS:
        ratio, level = MALLETS[voice]
        sound += level * np.sin(ratio * phase) * np.exp(-t / .17)
        sound += level * .51 * np.sin((ratio + 2.08) * phase) * np.exp(-t / .074)
    if voice in {"panpipe", "flute"}:
        breath = np.random.default_rng(pitch).standard_normal(len(t))
        sound += .085 * np.exp(-t / .036) * np.convolve(breath, [.25, .5, .25], "same")
    if voice in {"string", "mandolin", "brass"}:
        sound = .78 * sound + .27 * np.sin(phase * 1.0026 + .1)
    if voice == "vibra":
        sound *= .9 + .1 * np.cos(TAU * 4.4 * t)
    env = np.minimum(t / attack, 1) * (sustain + (1 - sustain) * np.exp(-t / decay))
    env *= np.maximum(0, 1 - np.maximum(t - hold, 0) / release) ** 2
    return (sound * env / (sum(abs(w) for w in weights) ** .65)).astype(np.float32)


@lru_cache(maxsize=64)
def drum(voice, variation):
    duration = {"kick": .23, "snare": .19, "rim": .10, "shaker": .08, "hat": .10, "tom": .27}[voice]
    t = np.arange(round(RATE * duration)) / RATE
    noise = np.random.default_rng(909 + variation * 691).normal(size=len(t))
    smooth = np.convolve(noise, np.ones(7) / 7, "same")
    high = noise - smooth
    if voice == "kick":
        wave = np.sin(TAU * (49 * t + 3.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 19)
        wave += .19 * smooth * np.exp(-t * 115)
    elif voice == "snare":
        wave = (.55 * high + .37 * smooth) * np.exp(-t * 29)
        wave += .53 * np.sin(TAU * (162 * t + .45 * (1 - np.exp(-t * 35)))) * np.exp(-t * 31)
    elif voice == "rim":
        wave = (.72 * np.sin(TAU * 720 * t) + .37 * np.sin(TAU * 412 * t)) * np.exp(-t * 95)
        wave += .27 * high * np.exp(-t * 53)
    elif voice == "tom":
        wave = np.sin(TAU * (97 * t + 1.7 * (1 - np.exp(-t * 22)))) * np.exp(-t * 14)
    elif voice == "shaker":
        wave = high * np.exp(-t * 60) * (1 - np.exp(-t * 210))
    else:
        wave = (.67 * high + .16 * np.sin(TAU * 3210 * t) * np.sin(TAU * 4284 * t)) * np.exp(-t * 47)
    env = np.minimum(t / .002, 1) * np.minimum((duration - t) / .014, 1)
    return (wave * env).astype(np.float32)


class Arrangement:
    def __init__(self, score):
        self.s = score
        self.scale = SCALES[score.mode]
        self.beat = 60 / score.bpm
        self.mix = np.zeros((round(16 * score.beats * self.beat * RATE), 2), np.float32)
        self.random = np.random.default_rng(stable_seed(score.id))
        self.battle = score.id.startswith("battle-")
        self.quiet = score.groove in QUIET

    def midi(self, degree, transpose=0):
        octave, position = divmod(degree - 1, len(self.scale))
        return self.s.tonic + 12 * octave + self.scale[position] + transpose

    def add(self, signal, when, level, pan):
        start = round(when * self.beat * RATE) % len(self.mix)
        left = math.cos((pan + 1) * math.pi / 4) * level
        right = math.sin((pan + 1) * math.pi / 4) * level
        n = min(len(signal), len(self.mix) - start)
        self.mix[start:start+n, 0] += signal[:n] * left
        self.mix[start:start+n, 1] += signal[:n] * right
        if n < len(signal):
            self.mix[:len(signal)-n, 0] += signal[n:] * left
            self.mix[:len(signal)-n, 1] += signal[n:] * right

    def play(self, voice, degree, when, length, level, pan=0, transpose=0):
        pitch = self.midi(degree, transpose)
        self.add(note(voice, pitch, max(25, round(length * self.beat * 1000))),
                 when, level * self.random.uniform(.94, 1.05), pan)

    def melody(self, bar, phrase):
        j = 0
        while j < len(phrase):
            sym = phrase[j]
            k = j + 1
            while k < len(phrase) and phrase[k] == "-":
                k += 1
            if sym != ".":
                degree = int(sym)
                onset = bar * self.s.beats + j / 2
                swing = .075 if self.s.groove in {"market", "waltz", "sailing", "parlor"} and j % 2 else 0
                sustain = (k - j) * (.42 if self.battle else .46)
                accent = .62 if j % 4 == 0 else .53
                self.play(self.s.lead, degree, onset + swing, sustain, accent, -.07)
                # A second voice joins the recapitulation in thirds and brief antiphonal answers.
                if bar >= 8 and j % 3 == 0 and bar % 4 != 3:
                    self.play(self.s.answer, degree - 2, onset + .03, sustain * .8, .22, .42)
                if bar in {3, 7, 11, 15} and k == len(phrase) and sustain >= .8:
                    self.play(self.s.answer, degree + 2, onset + .5, .35, .19, .44)
            j = k

    def backline(self, bar, root):
        s, beats = self.s, self.s.beats
        t = bar * beats
        degree_count = len(self.scale)
        triad = (root, root + (1 if degree_count == 5 else 2), root + (3 if degree_count == 5 else 4))
        bass_shift = -24 if self.midi(root) > 62 else -12
        if self.battle:
            bass_shift -= 12 if self.midi(root, bass_shift) > 45 else 0
        if self.quiet:
            self.play("bass", root, t, beats * .61, .30, -.06, bass_shift)
            if bar % 2:
                self.play("bass", triad[2], t + beats - .75, .54, .20, -.06, bass_shift)
        elif self.battle:
            rhythm = (.0, .75, 1.5, 2.5, 3.5, 4.25)
            for i, loc in enumerate(rhythm):
                if loc >= beats or (bar % 4 == 3 and i == 3):
                    continue
                degree = (root, root, triad[2], root + degree_count, triad[1], triad[2])[i]
                self.play("bass-pick", degree, t + loc, .42 if i else .58, .49 if i == 0 else .36, -.04, bass_shift)
        else:
            self.play("bass", root, t, .93, .42, -.03, bass_shift)
            self.play("bass", triad[2], t + (1.5 if beats == 3 else 2), .7, .33, -.03, bass_shift)
            if bar % 4 == 3:
                self.play("bass", root + 1, t + beats - .5, .38, .23, -.03, bass_shift)

        if s.harmony in {"string", "hollow", "glass"}:
            for i, d in enumerate(triad):
                self.play(s.harmony, d, t + i * .022, beats * .84, .122 if self.battle else .156,
                          (-.61, .47, -.16)[i], -12)
            if self.battle or s.groove in {"prism", "snow"}:
                for k in range(1, beats * 2, 2):
                    self.play("harp", triad[(k // 2 + bar) % 3], t + k / 2, .27, .17, .48)
        elif s.groove in {"market", "sailing", "trek", "surge", "climb"}:
            for beat in range(beats):
                if s.groove == "trek" and beat % 2 == 0:
                    continue
                for i, d in enumerate(triad):
                    self.play(s.harmony, d, t + beat + .5 + i * .025, .24, .165, .40, -12)
        else:
            for k in range(beats * 2):
                if k % 2 == 0 and self.battle or (self.quiet and k not in {0, 2, 5}):
                    continue
                self.play(s.harmony, triad[(k + bar) % 3], t + k / 2, .38, .24, .38, -12 if k % 3 else 0)

        # A short answering figure fills the space left at the end of a phrase.
        if bar % 2 or bar >= 8:
            length = beats * .5
            for i, d in enumerate((triad[2], triad[1], root)):
                if self.quiet and i == 1:
                    continue
                self.play(s.answer, d, t + beats - length + i * length / 3,
                          length / 3 * .75, .21 if self.battle else .17, .5, -12 if self.battle else 0)

    def percussion(self, bar):
        beats = self.s.beats
        gain = .36 if self.battle else .16 if self.quiet else .25
        for lane, row in enumerate(DRUMS[self.s.groove]):
            assert len(row) == beats * 2, (self.s.id, row)
            for k, mark in enumerate(row):
                if mark == "." or (self.quiet and bar % 4 == 3 and k > 2):
                    continue
                name = ("kick", "rim" if mark == "r" else "snare", "shaker" if mark == "s" else "hat")[lane]
                pan = (-.03, -.17, .43)[lane]
                level = (1.75, .87, .32)[lane] * gain
                self.add(drum(name, (bar + k) % 4), bar * beats + k / 2, level, pan)
        if bar % 4 == 3 and not self.quiet:
            # A pickup on the last sixteenth announces the next four-bar phrase.
            for i in range(2 if self.battle else 1):
                self.add(drum("tom" if i == 0 else "snare", bar % 3),
                         (bar + 1) * beats - .5 + i * .25, gain * .7, .23 - .43 * i)

    def render(self):
        bars = [text.split() for text in self.s.tune.split("|")]
        chords = [int(value) for value in self.s.chords.split()]
        assert len(bars) == len(chords) == 8
        for bar in range(16):
            phrase = bars[bar % 8]
            assert len(phrase) == self.s.beats * 2, (self.s.id, bar, phrase)
            self.melody(bar, phrase)
            self.backline(bar, chords[bar % 8])
            self.percussion(bar)
        # Circular early reflections retain the preceding bar's tail at the loop point.
        dry = self.mix.copy()
        for seconds, gain in [(.043, .11), (.089, .08), (.139, .046), (.196, .029)]:
            delay = seconds * (1.48 if self.quiet else .9)
            self.mix += np.roll(dry[:, ::-1], round(RATE * delay), axis=0) * gain
        self.mix -= self.mix.mean(axis=0, dtype=np.float64).astype(np.float32)
        rms = np.sqrt(np.mean(self.mix ** 2, dtype=np.float64))
        target = .120 if self.battle else .088 if self.quiet else .108
        self.mix *= min(target / rms, .82 / np.max(np.abs(self.mix)))
        return self.mix


def check(path, frames):
    data, rate = sf.read(path, dtype="float32", always_2d=True)
    if rate != RATE or data.shape != (frames, 2):
        raise ValueError(f"Loop length or channel count differs after encoding: {path}")
    peak = np.max(np.abs(data))
    rms = np.sqrt(np.mean(data ** 2))
    seam = np.max(np.abs(data[0] - data[-1]))
    blocks = data[: len(data) // 3200 * 3200].reshape(-1, 3200, 2)
    block_rms = np.sqrt(np.mean(blocks ** 2, axis=(1, 2)))
    variation = 20 * math.log10(np.percentile(block_rms, 95) / np.percentile(block_rms, 5))
    if not (.03 < rms < .18 and peak < .97 and seam < .055 and variation > 2.):
        raise ValueError(f"{path}: peak={peak:.3f} RMS={rms:.3f} seam={seam:.4f} dynamics={variation:.1f} dB")
    return peak, rms, seam, variation


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="decode existing files and verify lengths and levels")
    args = parser.parse_args()
    folder = PUBLIC / "audio" / "music"
    folder.mkdir(parents=True, exist_ok=True)
    entries = []
    for score in SCORES:
        file = folder / (score.id + ".ogg")
        frames = round(16 * score.beats * 60 / score.bpm * RATE)
        if not args.check:
            mix = Arrangement(score).render()
            with sf.SoundFile(file, "w", RATE, channels=2, format="OGG", subtype="VORBIS") as stream:
                for start in range(0, len(mix), 4096):
                    stream.write(mix[start:start+4096])
        peak, rms, seam, variation = check(file, frames)
        print(f"{score.id:<17} {frames/RATE:5.1f}s   peak {peak:.2f}  RMS {rms:.3f}  seam {seam:.4f}  range {variation:4.1f} dB", flush=True)
        entries.append(dict(id=score.id, name=score.name, context=score.context, duration=round(frames / RATE, 3),
                            src="/audio/music/" + file.name, bpm=score.bpm))
    if not args.check:
        (folder.parent / "music.json").write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
