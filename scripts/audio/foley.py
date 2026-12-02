"""Render Kaldera's original interface, adventure and battle sounds.

Run with Python and NumPy. WAV files go directly into the game's public folder.
No recorded samples or soundfonts are used.
"""

import argparse
import hashlib
import json
from pathlib import Path
import wave

import numpy as np


RATE = 32000
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/audio/sfx"
MANIFEST = ROOT / "public/audio/sfx.json"
TAU = 2 * np.pi

# Partial amplitudes and frequency ratios. A little inharmonicity gives the
# plucks and bells a struck rather than continuously oscillating quality.
TIMBRES = {
    "round": [(1, 1), (2, .14), (3, .045)],
    "reed": [(1, 1), (2, .18), (3, .27), (5, .085)],
    "pulse": [(1, 1), (2, .26), (3, .25), (4, .11), (6, .06)],
    "wood": [(1, 1), (2.79, .29), (4.47, .15)],
    "bell": [(1, 1), (2.003, .29), (2.76, .15), (4.08, .14)],
    "glass": [(1, 1), (2.35, .26), (3.87, .10)],
}


def axis(duration):
    return np.arange(max(8, round(RATE * duration))) / RATE


def envelope(t, attack, release, decay=0):
    duration = t[-1]
    fade_in = np.sin(.5 * np.pi * np.minimum(t / attack, 1)) ** 2
    fade_out = np.sin(.5 * np.pi * np.minimum((duration - t) / release, 1)) ** 2
    return fade_in * fade_out * np.exp(-decay * t / duration)


def synth(start, end, duration, timbre="round", attack=.003, release=.018,
          decay=2.4, vibrato=0, drift=0):
    t = axis(duration)
    freq = np.geomspace(start, end, t.size)
    freq *= 1 + vibrato * np.sin(TAU * 5.4 * t) + drift * np.sin(TAU * t / duration)
    phase = TAU * np.cumsum(freq) / RATE
    signal = np.zeros_like(t)
    for ratio, weight in TIMBRES[timbre]:
        if max(start, end) * ratio < RATE * .45:
            # Higher partials ring down first on struck surfaces.
            damping = max(0, ratio - 1) if timbre in {"glass", "bell", "wood"} else .1
            signal += weight * np.sin(phase * ratio) * np.exp(-damping * t / duration)
    return signal * envelope(t, attack, release, decay)


def band(rng, duration, center, width=.8, attack=.003, release=.018, decay=2.5):
    t = axis(duration)
    bins = np.fft.rfftfreq(t.size, 1 / RATE)
    shape = np.exp(-.5 * (np.log2(np.maximum(bins, 1) / center) / width) ** 2)
    shape[0] = 0
    spectrum = np.fft.rfft(rng.normal(size=t.size)) * shape
    noise = np.fft.irfft(spectrum, n=t.size)
    noise /= max(np.sqrt(np.mean(noise ** 2)) * 2.2, 1e-8)
    return noise * envelope(t, attack, release, decay)


class Scene:
    def __init__(self, seed):
        digest = hashlib.blake2s(seed.encode(), digest_size=8).digest()
        self.rng = np.random.default_rng(int.from_bytes(digest, "little"))
        self.buf = np.zeros(round(RATE * 4.0))
        self.end = 0

    def add(self, when, signal, level=1):
        i = round(when * RATE)
        self.buf[i:i + len(signal)] += signal * level
        self.end = max(self.end, i + len(signal))

    def tone(self, when, low, high, duration, level, **kwargs):
        self.add(when, synth(low, high, duration, **kwargs), level)

    def noise(self, when, center, duration, level, **kwargs):
        self.add(when, band(self.rng, duration, center, **kwargs), level)

    def note(self, when, midi, duration, level, timbre, **kwargs):
        freq = 440 * 2 ** ((midi - 69) / 12)
        self.tone(when, freq, freq, duration, level, timbre=timbre, **kwargs)

    def notes(self, timbre, notes):
        for when, midi, length, gain in notes:
            self.note(when, midi, length, gain, timbre)

    def finish(self, peak, echo=0):
        x = self.buf[:self.end].copy()
        if echo:
            # Two short room reflections leave the attack and rhythmic contour intact.
            dry = x
            x = np.pad(dry, (0, round(RATE * .107)))
            for sec, gain in [(.057, echo), (.107, echo * .46)]:
                offset = round(RATE * sec)
                x[offset:offset + len(dry)] += dry * gain
        x -= np.mean(x) * envelope(np.arange(x.size) / RATE, .005, .008)
        x *= envelope(np.arange(x.size) / RATE, .0012, .008)
        x *= peak / max(abs(x).max(), 1e-7)
        return np.rint(x * 32767).astype("<i2")


def step(s, ground, variant):
    rng = s.rng
    pitch = [1.0, .95, 1.035][variant]
    length = [1.0, 1.09, .95][variant]
    toe = [.050, .062, .045][variant]
    intensity = [1.0, .88, .95][variant]

    def brush(when, freq, duration, level, width=.58):
        s.noise(when, freq * pitch, duration * length, level, width=width,
                attack=.019, release=.035, decay=1.8)

    # A soft sole takes the weight first. Material is heard in the short release.
    brush(0, 185, .108, .50, width=.68)
    if ground == "grass":
        brush(.009, 710, .125, .36)
        brush(toe, 1220, .093, .20)
    elif ground == "stone":
        s.tone(.002, 185 * pitch, 128, .086, .20, attack=.014, release=.030)
        brush(.007, 610, .077, .32)
        brush(toe, 410, .062, .16)
    elif ground == "wood":
        s.tone(.003, 220 * pitch, 193 * pitch, .128, .32, timbre="wood",
               attack=.016, release=.035, decay=2.7)
        brush(toe, 470, .088, .17)
    elif ground == "sand":
        brush(.010, 480, .158, .32, width=.83)
        brush(toe, 830, .117, .23)
    elif ground == "ice":
        brush(.010, 680, .079, .22)
        brush(toe / 2, 1180, .136, .27, width=.32)
    else:
        brush(.007, 340, .104, .33)
        brush(toe, rng.uniform(650, 800), .084, .14)
    return s.finish(.12 * intensity)


def make(name, variant=0):
    s = Scene(f"{name}/{variant}")
    if name.startswith("step-"):
        return step(s, name[5:], variant)
    echo = 0
    peak = .46
    if name == "start":
        s.notes("pulse", [(0, 65, .12, .45), (.10, 72, .12, .38), (.20, 76, .10, .42)])
        s.notes("bell", [(.31, 77, .43, .62), (.31, 65, .35, .28)])
        echo = .13
    elif name == "menu-open":
        s.tone(0, 364, 512, .044, .46, timbre="pulse")
        s.note(.035, 76, .104, .54, "wood")
        peak = .34
    elif name == "menu-close":
        s.note(0, 74, .042, .35, "wood")
        s.tone(.026, 476, 305, .084, .51, timbre="reed", decay=3.1)
        peak = .31
    elif name == "select":
        s.tone(0, 643, 732, .039, .75, timbre="wood", release=.012)
        s.noise(0, 2260, .021, .10, width=.7)
        peak = .27
    elif name == "door":
        s.noise(0, 1810, .029, .43)
        s.tone(.016, 330, 257, .069, .45, timbre="wood")
        s.tone(.044, 173, 242, .17, .19, timbre="reed", release=.046, vibrato=.013)
        s.noise(.045, 760, .19, .25, attack=.031, release=.040, decay=.8)
        s.tone(.218, 132, 70, .142, .72, timbre="wood", decay=3.5)
        s.noise(.218, 890, .103, .55, width=1.32)
    elif name == "stairs":
        for when, f, vol in [(0, 194, .72), (.103, 170, .58), (.196, 158, .48)]:
            s.tone(when, f, f * .51, .087, vol, timbre="wood")
            s.noise(when, 1100, .049, vol * .64)
        echo = .20
    elif name == "teleport":
        for i, midi in enumerate([60, 67, 71, 74, 79, 83]):
            s.note(i * .034, midi, .14, .3 + .035 * i, "glass")
        s.noise(.02, 1320, .27, .28, attack=.13, release=.035, decay=.1)
        s.tone(.225, 1120, 335, .147, .36, timbre="round")
        echo = .15
    elif name == "sleep":
        s.noise(0, 910, .25, .19, attack=.04, width=1.2)
        s.notes("bell", [(.10, 76, .37, .42), (.32, 72, .43, .38), (.60, 67, .63, .41)])
        s.note(.60, 60, .58, .24, "round", attack=.03)
        echo, peak = .21, .39
    elif name == "dialogue":
        # Short, wordless vowels only once at the start of a conversation.
        for when, f, seconds, g in [(0, 214, .048, .56), (.062, 254, .058, .66), (.132, 230, .062, .4)]:
            s.tone(when, f * .9, f * 1.04, seconds, g, timbre="reed", attack=.007, release=.013, decay=.75)
        peak = .28
    elif name == "shop":
        for when, f, vol in [(0, 1190, .42), (.085, 1560, .48), (.129, 1920, .22)]:
            s.tone(when, f, f * .996, .19, vol, timbre="glass", decay=4)
            s.noise(when, 2220, .026, vol * .56)
        s.note(.18, 79, .19, .35, "wood")
        peak = .39
    elif name == "outfit":
        s.noise(0, 1450, .19, .53, width=1.16, attack=.045, release=.042, decay=.76)
        s.noise(.112, 2350, .092, .37, attack=.023)
        s.notes("bell", [(.17, 78, .168, .37), (.235, 85, .25, .50)])
        echo = .13
    elif name == "save":
        s.notes("wood", [(0, 67, .09, .45), (.085, 71, .09, .44), (.19, 74, .24, .55)])
        s.note(.19, 62, .19, .27, "round")
    elif name == "wild-sign":
        s.noise(0, 1900, .074, .50, attack=.014)
        s.noise(.06, 2800, .106, .42, attack=.023)
        s.tone(.085, 692, 857, .079, .34, timbre="wood")
        peak = .35
    elif name == "encounter":
        s.tone(0, 158, 64, .245, .68, timbre="pulse")
        s.noise(0, 910, .114, .50, width=1.25)
        s.notes("reed", [(.095, 62, .07, .38), (.176, 65, .07, .38), (.252, 71, .19, .56)])
        s.note(.252, 59, .16, .35, "wood")
    elif name == "throw":
        for delay, center in [(0, 580), (.035, 1160), (.081, 2210)]:
            s.noise(delay, center, .111, .30, width=.75, attack=.024, release=.039, decay=.5)
        s.tone(.028, 468, 934, .116, .24, timbre="round", attack=.016)
        s.tone(.179, 265, 140, .076, .64, timbre="wood")
        s.noise(.179, 2140, .038, .36)
    elif name == "catch":
        for when, f in [(0, 645), (.15, 765)]:
            s.tone(when, f, f * .76, .042, .45, timbre="wood")
            s.noise(when, 1920, .025, .28)
        s.notes("bell", [(.29, 69, .16, .42), (.382, 73, .17, .43), (.478, 76, .35, .58)])
        s.note(.478, 57, .28, .35, "round")
        echo = .12
    elif name == "break-free":
        s.tone(0, 236, 746, .081, .47, timbre="pulse")
        s.noise(.053, 1930, .177, .76, width=1.25, attack=.002)
        s.tone(.07, 860, 321, .185, .34, timbre="reed")
        s.tone(.205, 264, 182, .08, .32, timbre="wood")
    elif name == "potion":
        for when, f, sec in [(0, 350, .083), (.071, 486, .097), (.152, 652, .102)]:
            s.tone(when, f * .67, f * 1.26, sec, .50, timbre="round")
            s.noise(when, 1710, .027, .12)
        s.notes("glass", [(.22, 81, .19, .40), (.28, 85, .245, .32)])
        echo = .12
    elif name == "hit":
        s.tone(0, 207, 61, .124, .84, timbre="round", decay=4.2)
        s.noise(0, 1420, .088, .69, width=1.27)
        s.noise(.014, 360, .082, .28, width=.86)
        peak = .40
    elif name == "faint":
        s.tone(0, 506, 161, .20, .60, timbre="reed", attack=.009, decay=1.2)
        s.tone(.158, 176, 59, .26, .46, timbre="round")
        s.noise(.238, 485, .102, .32)
    elif name == "mega":
        s.tone(0, 65, 107, .54, .45, timbre="pulse", attack=.08, release=.10, decay=.16)
        for i, midi in enumerate([49, 56, 61, 65, 68, 73, 80]):
            s.note(.02 + i * .059, midi, .17, .39, "bell")
        s.noise(.16, 1660, .34, .39, width=1.24, attack=.26, release=.050, decay=.1)
        s.notes("reed", [(.48, 61, .39, .60), (.48, 68, .38, .31)])
        s.note(.485, 80, .45, .44, "glass")
        echo = .17
    elif name == "victory":
        s.notes("pulse", [(0, 64, .14, .54), (.15, 67, .087, .48), (.24, 69, .17, .52),
                           (.445, 67, .09, .44), (.55, 74, .34, .60)])
        s.notes("wood", [(0, 48, .18, .40), (.235, 53, .16, .43), (.55, 55, .31, .48)])
        s.note(.55, 78, .38, .28, "bell")
        echo = .16
    elif name == "defeat":
        s.notes("reed", [(0, 67, .21, .52), (.245, 63, .225, .51), (.51, 60, .44, .46)])
        s.note(.50, 48, .49, .35, "round", attack=.019)
        echo, peak = .14, .39
    elif name == "escape":
        for i, f in enumerate([682, 507, 371]):
            s.tone(i * .052, f, f * .76, .087, .46 - .07 * i, timbre="wood")
            s.noise(i * .052, 1210 - i * 190, .051, .22)
    else:
        raise KeyError(name)
    return s.finish(peak, echo)


CUES = {
    "start": ("Gerbang Kaldera", "Memulai permainan dari layar judul"),
    "menu-open": ("Buka menu", "Membuka menu permainan atau peta"),
    "menu-close": ("Tutup menu", "Kembali ke lapangan"),
    "select": ("Pilih", "Memilih tab atau perintah"),
    "door": ("Daun pintu", "Keluar atau masuk bangunan"),
    "stairs": ("Tangga batu", "Berpindah lantai di Gua Prisma"),
    "teleport": ("Pindah lokasi", "Teleport dari peta atau antar lantai"),
    "sleep": ("Menutup hari", "Beristirahat di tempat tidur"),
    "dialogue": ("Sapaan warga", "Memulai percakapan"),
    "shop": ("Keping di konter", "Membeli barang di kios"),
    "outfit": ("Ganti pakaian", "Berganti karakter di butik"),
    "save": ("Catatan tersimpan", "Menyimpan progres"),
    "wild-sign": ("Semak berdesir", "Tanda kehadiran Pokémon liar"),
    "encounter": ("Tantangan datang", "Memasuki pertarungan"),
    "throw": ("Lempar Poké Ball", "Bola melesat dan mengenai sasaran"),
    "catch": ("Tertangkap", "Pengunci bola menutup dan tangkapan berhasil"),
    "break-free": ("Bola terbuka", "Pokémon liar lolos dari bola"),
    "potion": ("Tetes pemulih", "Obat memulihkan Pokémon"),
    "hit": ("Pukulan masuk", "Pokémon terkena serangan"),
    "faint": ("Tenaga habis", "Pokémon tumbang"),
    "mega": ("Resonansi Mega", "Pokémon berubah ke bentuk Mega"),
    "victory": ("Salam kemenangan", "Menang dalam battle"),
    "defeat": ("Akhir duel", "Kalah dalam battle"),
    "escape": ("Langkah menjauh", "Berhasil kabur dari pertarungan"),
    "step-grass": ("Langkah di rumput", "Gesekan bilah rumput dan pijakan lunak"),
    "step-stone": ("Langkah di batu", "Sentuhan sol di jalan batu dan dasar gua"),
    "step-wood": ("Langkah di kayu", "Resonansi papan lantai dan jembatan"),
    "step-sand": ("Langkah di pasir", "Dorongan telapak dan gesekan butiran"),
    "step-ice": ("Langkah di es", "Geseran pendek sol di atas es"),
    "step-earth": ("Langkah di tanah", "Pijakan pada jalur tanah kering"),
}


def build(check):
    if not check:
        OUT.mkdir(parents=True, exist_ok=True)
    entries, hashes = [], set()
    for key, (name, context) in CUES.items():
        urls = []
        duration = None
        for n in range(3 if key.startswith("step-") else 1):
            x = make(key, n)
            fn = key + (f"-{n + 1}" if n else "") + ".wav"
            path = OUT / fn
            if not check:
                with wave.open(str(path), "wb") as wav:
                    wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
                    wav.writeframes(x.tobytes())
            with wave.open(str(path), "rb") as wav:
                assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (1, 2, RATE), fn
                pcm = wav.readframes(wav.getnframes())
            assert pcm == x.tobytes(), fn
            peak = np.max(np.abs(x)) / 32768
            rms = np.sqrt(np.mean((x.astype(float) / 32768) ** 2))
            assert x[0] == x[-1] == 0, fn
            if key.startswith("step-"):
                assert .09 < peak <= .121 and .009 < rms < .04, fn
                power = np.abs(np.fft.rfft(x)) ** 2
                freqs = np.fft.rfftfreq(len(x), 1 / RATE)
                assert power[freqs >= 2500].sum() < .01 * power.sum(), fn
            else:
                assert 2500 / 32768 < peak < 23000 / 32768 and rms > .014, fn
            digest = hashlib.sha256(pcm).digest()
            assert digest not in hashes, fn
            hashes.add(digest)
            urls.append("/audio/sfx/" + fn)
            if n == 0:
                duration = round(len(x) / RATE, 4)
        entry = dict(id=key, name=name, context=context, duration=duration, src=urls[0])
        if len(urls) > 1:
            entry["variants"] = urls[1:]
        entries.append(entry)
    if check:
        assert json.loads(MANIFEST.read_text(encoding="utf-8")) == entries
    else:
        MANIFEST.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(entries)} cues, {len(hashes)} distinct PCM recordings checked.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check existing WAVs without rewriting.")
    build(parser.parse_args().check)
