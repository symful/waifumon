"""Compose the Kaldera move library from original gesture scores and oscillators.

Run python scripts/audio/moves.py to render, or add --check to audit the installed
library. Assets are mono so the game can position the attack on either side of
the arena. The renderer requires NumPy. No sample recordings are used.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import wave
from pathlib import Path

import numpy as np


ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public"
DIR = PUBLIC / "audio" / "moves"
MANIFEST = PUBLIC / "audio" / "moves.json"
SR = 32000
TAU = 2 * np.pi

# Every score has its own gesture, length in seconds, root MIDI note, and phrase
# in semitone offsets. Within each articulation, the phrase drives its impacts,
# resonances or successive gestures. Silence between steps is intentional.
SCORES = """
attackorder swarm .69 63 0,7,3,10,0
bugbuzz buzz .77 51 0,1,7
firstimpression jab .28 64 7,0
leechlife siphon .71 51 12,3,0
lunge rush .41 56 0,-5
megahorn heavy .63 43 0,7
pollenpuff seed .55 77 7,12,5
quiverdance dance .66 73 0,3,10,12
ragepowder dust .66 66 2,8,3,0
signalbeam beam .55 71 0,7,14
skittersmack flurry .47 68 5,-2,3
xscissor blade .49 65 5,-4
assurance jab .37 47 3,-5
crunch bite .51 40 5,-2,0
darkestlariat spin .67 44 0,3,-7,0
darkpulse pulse .69 47 0,1,-5
fierywrath burst .76 47 0,-2,3
foulplay swipe .46 54 0,1,-5
hyperspacefury flurry .74 52 0,9,-2,5,-7
nastyplot omen .65 69 0,1,6
nightdaze pulse .70 42 7,6,0
suckerpunch jab .31 50 7,-4
throatchop blade .32 53 3,-8
dracometeor fall .92 44 12,7,3,-5
dragonclaw blade .48 57 0,4,7
dragonenergy beam .84 57 -5,0,12
dragonpulse pulse .69 55 0,7,12
dynamaxcannon cannon .81 46 0,12,-5
glaiverush rush .70 48 0,7,-2
outrage flurry .75 46 3,-2,7,0
spacialrend blade .70 74 0,-11
aurawheel spin .62 68 0,7,12,7
doubleshock spark .58 68 0,12
electrodrift rush .71 60 -7,0,12
fusionbolt spark .72 54 -7,0,7
plasmafists flurry .52 60 0,5
supercellslam heavy .75 50 7,-7
thunderbolt spark .59 65 0,7,3
thunderclap jab .38 70 0,-12
thunderwave pulse .66 69 0,6,0,6
volttackle rush .56 55 0,12
wildcharge rush .62 53 -5,7,0
alluringvoice song .81 72 0,3,7,5
dazzlinggleam prism .73 82 0,4,7,12
fleurcannon cannon .83 72 0,7,16
moonblast orb .73 75 0,7,12,3
playrough flurry .55 66 0,5,7,3
aurasphere orb .65 54 0,7,5
axekick heavy .63 49 12,-7
bodypress heavy .73 41 3,-5
bulkup buff .64 50 0,5,7
closecombat flurry .64 52 0,-3,5,0,-7
counter jab .52 54 -2,7,0
hammerarm heavy .66 45 3,-3
highjumpkick rush .69 51 7,14,-7
jumpkick rush .51 52 5,10,-3
machpunch jab .29 60 0,-5
sacredsword blade .57 69 0,7,12
secretsword blade .50 74 3,10
superpower burst .75 44 0,7,-5
upperhand jab .34 60 -4,7
vacuumwave gust .53 62 7,0
armorcannon cannon .72 46 -7,0,5
eruption burst .87 42 0,3,-5,7
flamethrower flame .76 53 0,2,7
flareblitz rush .63 55 0,5,12
fusionflare orb .74 59 -5,7,12,7
heatwave hotwind .87 49 0,5,-2
mindblown burst .80 70 12,6,-9
overheat flame .90 46 0,7,-5,3
willowisp omen .79 78 2,6,0,7
acrobatics rush .58 70 0,12,7
aerialace swipe .39 70 12,0
aircutter blade .48 72 5,0,7
airslash blade .59 67 7,-5
beakblast cannon .69 58 0,7,-5
bleakwindstorm gust .85 54 0,-5,3,-7
bravebird rush .66 59 7,12,-5
chatter song .59 80 0,5,-2,10,3
dragonascent rush .81 52 -5,0,7,14
drillpeck buzz .57 69 12,7,0
dualwingbeat gust .58 62 -3,7
fly gust .77 66 0,12,-5
hurricane spin .93 51 -5,0,5,0
oblivionwing siphon .83 55 12,7,3,-5
roost restore .79 64 7,4,2,0
tailwind gust .77 71 0,5,10
astralbarrage swarm .85 74 0,7,12,3,10
destinybond omen .81 58 0,6,0
moongeistbeam beam .85 69 7,3,12
shadowball orb .74 50 0,-1,7
shadowbone heavy .55 50 7,-5
shadowclaw blade .53 63 0,-2,-5
shadowpunch jab .41 51 5,0
shadowsneak swipe .30 72 7,-7
spectralthief siphon .71 63 -5,0,6,12
spiritshackle seed .65 63 12,3,-5
appleacid bubbles .64 71 5,-2,-5
chloroblast cannon .79 61 -5,0,12
energyball orb .63 67 0,4,7
gigadrain siphon .76 67 12,7,0,4
gravapple fall .62 52 12,0,-7
ivycudgel heavy .59 55 5,0
leafblade blade .42 73 0,7
leafstorm swarm .77 72 0,5,7,12,-5
petalblizzard swarm .74 82 0,4,7,12,7,4
petaldance dance .83 78 0,5,7,12,7
powerwhip swipe .48 65 12,-7,0
seedbomb seed .52 68 0,-5
sleeppowder dust .96 76 12,7,3,0
spore dust .79 69 7,4,0
woodhammer heavy .65 46 0,-5
earthpower tremor .79 47 -5,0,7
earthquake tremor .97 35 0,-5,2,-2,-7
highhorsepower rush .70 43 -5,0,-2,5
stompingtantrum flurry .69 39 0,-2,3,-5
blizzard gust .93 72 0,12,5,-2
glaciallance blade .67 73 0,7,-7
icebeam beam .69 80 0,7,12
icehammer heavy .61 54 7,-5
iceshard shard .37 88 12,0
icespinner spin .67 74 0,7,3,12
iciclecrash fall .74 78 14,10,7,-2
iciclespear shard .57 82 0,7,12,7
mountaingale gust .76 67 12,7,-5
bide ward .73 47 0,7,0
bloodmoon orb .86 51 7,3,-5
bodyslam heavy .61 45 0,-7
boomburst burst .79 43 0,7,0
doubleedge rush .63 52 0,7,-4
encore song .60 72 0,4,7,4
extremespeed rush .43 65 -5,7,14
facade swipe .46 56 7,-2
fakeout jab .27 72 7,0
followme song .54 81 0,7,5
headcharge rush .59 47 0,-2,5
hiddenpower orb .60 65 0,6,10
hypervoice song .80 54 0,5,7
megakick heavy .60 47 7,-4
protect ward .68 80 0,7,12
quickattack swipe .26 75 12,-5
recover restore .86 71 0,4,7,12
revelationdance dance .82 72 0,7,5,12
round song .58 69 0,7,4
strength heavy .55 46 -5,0
swordsdance dance .72 80 0,7,12,19
technoblast cannon .71 65 0,6,12
terablast prism .69 74 0,4,10,14
thrash flurry .69 49 0,7,-3,5
transform morph .75 68 -5,0,6,12
triattack spark .70 66 0,4,7
uproar song .70 52 0,3,-2,1
crosspoison blade .49 64 3,-4
direclaw blade .45 59 0,6,-2
gunkshot bubbles .66 51 7,-5,0
malignantchain siphon .85 57 0,1,6,3
poisonjab jab .39 61 5,-5
sludgebomb bubbles .69 49 0,3,-4
sludgewave hotwind .80 46 7,0,-5
toxic bubbles .72 61 3,1,-5,0
venoshock pulse .55 60 0,6,-1
calmmind restore .83 70 0,7,2
freezingglare beam .66 78 0,1,7
lusterpurge prism .70 74 0,7,11,14
mirrorcoat ward .75 83 12,7,0
mistball orb .67 73 7,10,0
photongeyser beam .84 77 -5,0,7,12
psyblade blade .64 72 0,6
psychic morph .75 69 0,6,12,7
psychicfangs bite .52 60 7,3
psystrike pulse .76 66 0,3,7
zenheadbutt jab .50 58 -5,7,0
ancientpower tremor .76 55 0,7,3
diamondstorm shard .85 82 0,7,12,4,14
headsmash heavy .72 41 7,-7
mightycleave blade .63 49 7,-5
powergem prism .60 79 0,4,7
rockslide fall .84 41 12,7,2,-2,-5
rocktomb fall .70 48 12,7,0
stoneedge shard .64 58 0,3,7,-5
wideguard ward .77 58 -5,0,7
bulletpunch jab .30 67 7,-5
flashcannon cannon .72 69 -5,0,12
gigatonhammer heavy .90 36 12,-12
ironhead jab .49 56 0,-7
irontail swipe .56 54 7,-5
makeitrain fall .86 83 0,7,12,4,14,7
meteormash heavy .62 52 7,-5
smartstrike blade .46 70 0,12
spinout spin .73 48 0,7,3,-7
steelroller tremor .68 48 0,3,-2
sunsteelstrike rush .75 62 0,7,12,-5
tachyoncutter blade .63 83 7,0,12
aquajet rush .40 65 0,12
aquatail swipe .54 61 7,0
crabhammer heavy .64 51 7,-5
hydropump jet .77 56 0,7,2
jetpunch jab .39 64 0,-5
liquidation jet .58 53 -2,5,0
steameruption burst .83 63 0,7,-2
surf hotwind .85 58 -5,0,7
tripledive bubbles .74 64 7,0,-5
watershuriken shard .54 74 0,7,5,12
waterspout jet .82 63 -5,0,7,12
wavecrash rush .66 52 0,7,-5
struggle heavy .47 53 0,-5
"""


TYPES = {
    "Normal": ("Normal", 1150, "reed"), "Fire": ("Api", 1450, "brass"),
    "Water": ("Air", 1040, "hollow"), "Grass": ("Daun", 2230, "wood"),
    "Electric": ("Listrik", 2750, "spark"), "Ice": ("Es", 3250, "glass"),
    "Fighting": ("Petarung", 830, "wood"), "Poison": ("Racun", 760, "hollow"),
    "Ground": ("Tanah", 610, "wood"), "Flying": ("Terbang", 2400, "flute"),
    "Psychic": ("Psikis", 2050, "bell"), "Bug": ("Serangga", 2670, "reed"),
    "Rock": ("Batu", 930, "clay"), "Ghost": ("Hantu", 1260, "bell"),
    "Dragon": ("Naga", 1550, "brass"), "Dark": ("Gelap", 1040, "clay"),
    "Steel": ("Baja", 2680, "metal"), "Fairy": ("Peri", 2840, "glass"),
}
CATEGORIES = {"Physical": "Fisik", "Special": "Spesial", "Status": "Status"}


def corpus():
    entries = json.loads((PUBLIC / "battle-data.json").read_text(encoding="utf8"))
    moves = {m["id"]: m for pokemon in entries for m in pokemon["moves"]}
    moves["struggle"] = {"id": "struggle", "name": "Struggle", "type": "Normal", "category": "Physical"}
    return moves


def scorebook():
    book = {}
    for line in SCORES.strip().splitlines():
        key, gesture, seconds, midi, steps = line.split()
        assert key not in book, key
        book[key] = (gesture, float(seconds), int(midi), [int(n) for n in steps.split(",")])
    return book


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def envelope(t, attack=.015, tail=.075, decay=1.0):
    end = len(t) / SR
    return (np.minimum(t / attack, 1) ** .8 * np.minimum((end - t) / tail, 1) ** 1.25
            * np.exp(-decay * t / end))


class Voice:
    """A small deterministic synth. All partials are rendered directly at audio rate."""

    def __init__(self, key, seconds):
        self.rng = np.random.default_rng(int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big"))
        self.signal = np.zeros(round(seconds * SR))

    def put(self, start, values):
        offset = round(start * SR)
        count = min(len(values), len(self.signal) - offset)
        if count > 0:
            self.signal[offset:offset + count] += values[:count]

    def tone(self, at, length, note, endnote, gain, instrument="flute", attack=.009, decay=1.9, vibrato=0):
        t = np.arange(max(1, round(length * SR))) / SR
        rate = hz(note + (endnote - note) * (t / length) ** .82)
        phase = TAU * np.cumsum(rate * (1 + vibrato * np.sin(TAU * 6.7 * t))) / SR
        s = np.sin(phase)
        if instrument in ("metal", "glass", "bell", "clay"):
            ratio, depth = {"metal": (2.73, 2.5), "glass": (3.98, 1.4),
                            "bell": (2.01, 1.9), "clay": (1.51, 2.4)}[instrument]
            s = np.sin(phase + depth * np.exp(-t / .078) * np.sin(ratio * phase))
            s += .15 * np.sin((ratio + .47) * phase) * np.exp(-t / .10)
        elif instrument == "hollow":
            s += .43 * np.sin(2 * phase) + .17 * np.sin(3.02 * phase)
        elif instrument == "reed":
            s += .38 * np.sin(3 * phase) + .16 * np.sin(5 * phase)
        elif instrument == "wood":
            s += (.48 * np.sin(3.91 * phase) + .18 * np.sin(6.21 * phase)) * np.exp(-t / .031)
        elif instrument == "brass":
            s += .51 * np.sin(2 * phase) + .26 * np.sin(3 * phase) + .13 * np.sin(4.02 * phase)
        elif instrument == "spark":
            s = np.sin(phase + 2.4 * np.sin(2.51 * phase)) + .22 * np.sin(4 * phase)
        else:
            s += .16 * np.sin(2 * phase)
        self.put(at, gain * s * envelope(t, attack, min(.095, length * .4), decay))

    def noise(self, at, length, start_hz, end_hz, gain, attack=.015, decay=.9, pulse=0):
        count = max(12, round(length * SR))
        t = np.arange(count) / SR
        spectrum = np.fft.rfft(self.rng.normal(size=count))
        scale = np.fft.rfftfreq(count, 1 / SR)
        sweep = np.zeros(count)
        position = t / length * 2
        for index, center in enumerate([start_hz, np.sqrt(start_hz * end_hz), end_hz]):
            gaussian = np.exp(-.5 * (np.log2(np.maximum(scale, 10) / center) / .68) ** 2)
            band = np.fft.irfft(spectrum * gaussian, n=count)
            sweep += band / max(.01, np.std(band)) * np.maximum(0, 1 - abs(position - index))
        if pulse:
            sweep *= .46 + .54 * (.5 + .5 * np.sin(TAU * pulse * t)) ** 2
        self.put(at, sweep * gain * .42 * envelope(t, attack, min(length / 3, .10), decay))

    def render(self):
        signal = self.signal
        # Short room reflections leave the rhythmic edge of each attack intact.
        dry = signal.copy()
        for delay, gain in [(.031, .105), (.069, .062)]:
            offset = round(delay * SR)
            signal[offset:] += dry[:-offset] * gain
        signal -= np.mean(signal)
        signal *= envelope(np.arange(len(signal)) / SR, .0035, .043, 0)
        signal = np.tanh(signal * 1.3)
        rms = np.sqrt(np.mean(signal ** 2))
        signal *= min(.72 / max(abs(signal)), .127 / rms)
        signal[[0, -1]] = 0
        return np.round(signal * 32767).astype("<i2")


def compose(key, info, score):
    gesture, duration, root, phrase = score
    voice = Voice(key, duration)
    _, texture, instrument = TYPES[info["type"]]
    work = duration * .87
    step = work / len(phrase)
    attacks = [(i * step, root + pitch) for i, pitch in enumerate(phrase)]

    def impact(at, note, size=1):
        voice.tone(at, .16 * size, note - 1, note - 19, .88, "clay", .002, 3.3)
        voice.tone(at, .11 * size, note + 10, note + 2, .26, instrument, .002, 3.8)
        voice.noise(at, .09 * size, texture * 1.5, texture * .55, .85, .003, 3.4)

    def glint(at, note, length, gain=.4):
        voice.tone(at, length, note, note + .05, gain, "glass", .004, 2.1)

    if gesture in ("jab", "swipe", "blade", "flurry", "heavy", "rush", "bite"):
        if gesture == "heavy":
            voice.noise(.004, work * .38, 410, texture * 1.9, .83, .05)
            impact(work * .35, root + phrase[-1], 2.0)
            for i, delta in enumerate(phrase):
                voice.tone(work * (.37 + .20 * i), work * .32, root + delta, root + delta - 3,
                           .42 / (i + 1), instrument)
        elif gesture == "rush":
            voice.noise(0, work * .7, texture * .3, texture * 2.0, 1.1, work * .18, .15)
            for at, note in attacks:
                voice.tone(at, step * .93, note, note + 10, .34, instrument, .018, .6)
            impact(work * .73, root, 1.15)
        else:
            for i, (at, note) in enumerate(attacks):
                if gesture in ("swipe", "blade"):
                    start = 1.7 if i % 2 == 0 else .7
                    end = .6 if i % 2 == 0 else 2.0
                    voice.noise(at, step * .84, texture * start, texture * end, 1.4,
                                .006 if gesture == "blade" else .012, 1.3)
                    if gesture == "blade":
                        voice.tone(at + .013, step * .82, note + 8, note, .41, "metal")
                elif gesture == "bite":
                    voice.noise(at, step * .6, 1600, 440, .93, .004, 2.5, 59)
                    impact(at + step * .26, note, .68)
                else:
                    voice.noise(at, step * .44, texture * .6, texture * 2, .67, .008)
                    impact(at + step * .31, note, .72 if gesture == "flurry" else .90)
    elif gesture in ("tremor", "fall", "shard", "seed", "bubbles"):
        for i, (at, note) in enumerate(attacks):
            if gesture == "tremor":
                voice.tone(at, step * 1.7, note + 2, note - 10, 1, "brass", .022, 2)
                voice.noise(at, step * 1.4, texture * .75, texture * .30, .95, .011, 1.2, 22)
                voice.tone(at + step * .42, step * .78, note + 18, note + 8, .22, "clay")
            elif gesture == "fall":
                voice.noise(at, step * .7, texture * 2.1, texture * .8, .67, .012, .3)
                voice.tone(at, step * .68, note + 13, note - 2, .35, instrument)
                impact(at + step * .56, note - 2, .82)
            elif gesture == "shard":
                voice.noise(at + .005, step * .49, texture * 1.6, texture, .6, .003, 1.4)
                voice.tone(at, step * 1.2, note, note - 1, .69, instrument, .002, 3)
                glint(at + step * .43, note + 9, step * .73, .26)
            elif gesture == "seed":
                voice.tone(at, step * .53, note - 8, note + 7, .62, "wood", .003)
                impact(at + step * .55, note - 8, .58)
            else:
                for j in range(3):
                    event = at + j * step * .23
                    voice.tone(event, step * .43, note - 10 + 5 * j, note + 8 + 7 * j,
                               .65 - .10 * j, "hollow", .004, 1.8)
                voice.noise(at, step * .9, 600, 1200, .38, .025)
    elif gesture in ("flame", "jet", "hotwind", "gust", "spin", "burst", "cannon"):
        if gesture in ("burst", "cannon"):
            voice.tone(0, work * .35, root - 7, root + 16, .55, instrument, .03, .2)
            voice.noise(0, work * .36, 350, texture * 1.8, .8, .065, .25)
            impact(work * .34, root - 5, 1.5)
            voice.noise(work * .34, work * .72, texture * 2, 230, 1.3, .002, 2.3)
        for i, (at, note) in enumerate(attacks):
            if gesture in ("burst", "cannon"):
                event = work * .36 + at * .55
                voice.tone(event, step * .60, note + (12 if gesture == "cannon" else 0),
                           note - 7, .44, instrument, .005, 2.0)
            elif gesture in ("flame", "hotwind"):
                voice.noise(at, step * 1.42, texture * .48, texture * 2.1, 1.2,
                            step * (.10 if gesture == "flame" else .44), .65,
                            32 if gesture == "flame" else 0)
                voice.tone(at, step * 1.2, note - 14, note - 19, .40, "brass", .035, .9)
                if gesture == "flame":
                    for jitter in voice.rng.uniform(.08, .85, 4):
                        voice.noise(at + jitter * step, .026, 2850, 1140, .62, .002, 2.4)
            elif gesture == "jet":
                voice.noise(at, step * 1.25, 980, 2900, 1.1, .025, .65, 43)
                voice.tone(at, step, note, note + 9, .42, "hollow", .018, 1.0)
                for j in range(3):
                    voice.tone(at + step * (.35 + j * .18), .065, note + 7 + j * 4,
                               note + 14 + j * 6, .28, "hollow", .003, 2)
            else:
                voice.noise(at, step * 1.21, texture * .52, texture * 1.74, 1.15,
                            step * .32, .6, 13 if gesture == "spin" else 0)
                voice.tone(at, step * .94, note + 6, note - 6, .39,
                           instrument if gesture == "spin" else "flute", .024, 1.4, .009)
    elif gesture in ("beam", "pulse", "orb", "spark", "buzz", "swarm", "siphon", "morph"):
        if gesture in ("beam", "buzz", "siphon", "morph"):
            voice.tone(.006, work, root - 7, root + phrase[-1], .38, instrument, .05, .32, .014)
        for i, (at, note) in enumerate(attacks):
            if gesture == "spark":
                for j in range(4):
                    event = at + step * (.03 + j * .14)
                    voice.tone(event, step * .23, note + 12 - 5 * j, note - 7 + 2 * j,
                               .56, "spark", .002, 1.8)
                    voice.noise(event, step * .18, 3200, 900, .90, .002, 2.5)
            elif gesture in ("swarm", "buzz"):
                voice.noise(at, step * .93, texture * .74, texture * 1.52, .78, .012, 1.4,
                            36 + i * 4 if gesture == "buzz" else 16)
                voice.tone(at, step * .86, note, note + 4, .43, instrument, .014, .9, .025)
            elif gesture == "pulse":
                voice.tone(at, step * .93, note + 5, note - 5, .85, instrument, .016, 2.2)
                voice.noise(at + step * .1, step * .54, texture * 1.5, texture * .5, .42, .012)
            elif gesture == "orb":
                voice.tone(at, step * 1.35, note - 3, note, .59, instrument, .033, .85, .008)
                glint(at + step * .22, note + 12, step * 1.1, .33)
            elif gesture == "beam":
                voice.tone(at, step * 1.3, note - 5, note + 2, .68, instrument, .025, .45)
                voice.noise(at, step * 1.3, texture, texture * 2.1, .54, .032, .4, 24)
            elif gesture == "siphon":
                voice.tone(at, step * 1.05, note + 3, note - 8, .72, "bell", .028, 1.5)
                voice.noise(at + step * .14, step * .84, texture * 1.4, texture * .7, .49, .025)
            else:
                voice.tone(at, step * 1.25, note - 9, note + 4, .61, "bell", .023, .9, .022)
                voice.tone(at + .011, step * 1.28, note + 13, note + 7, .27, "hollow")
        if gesture in ("beam", "orb"):
            impact(work * .83, root - 5, .73)
    elif gesture in ("prism", "dance", "song", "omen", "ward", "restore", "buff", "dust"):
        if gesture == "ward":
            voice.noise(0, work * .35, texture * .45, texture * 1.8, .78, .032, .2)
            voice.tone(work * .2, work * .81, root - 12, root - 12, .43, "bell", .042, .9)
        for i, (at, note) in enumerate(attacks):
            if gesture in ("restore", "prism"):
                glint(at, note, step * 1.7, .68)
                voice.tone(at + .012, step * 1.55, note - 12, note - 12, .35, "flute", .038, 1.45)
                if gesture == "prism":
                    glint(at + step * .33, note + 12, step * .73, .24)
            elif gesture in ("song", "omen", "buff"):
                instrument = {"song": "reed", "omen": "bell", "buff": "brass"}[gesture]
                voice.tone(at, step * 1.16, note - 2, note, .63, instrument, .027, .72, .014)
                voice.tone(at + .012, step * 1.08, note - 12, note - 12, .30, "hollow", .025)
            elif gesture == "ward":
                glint(at * .77 + work * .18, note, step * 1.65, .65)
            elif gesture == "dance":
                voice.tone(at, step * .70, note, note + 1, .59, instrument, .003, 2.4)
                voice.noise(at + step * .48, step * .27, texture * 1.64, texture, .45, .005, 2)
            else:
                voice.noise(at, step * 1.5, texture * .80, texture * 1.35, .50, .05, .9)
                glint(at + step * .25, note, step * 1.5, .48)
                glint(at + step * .53, note + 12, step, .18)
    else:
        raise ValueError(f"Unknown gesture for {key}: {gesture}")
    return voice.render()


def check(moves, scores):
    entries = json.loads(MANIFEST.read_text(encoding="utf8"))
    expected = set(moves)
    assert expected == scores.keys() == {entry["id"] for entry in entries}
    assert len(expected) == len(entries)
    assert expected == {file.stem for file in DIR.glob("*.wav")}
    fingerprints, peaks, levels = set(), [], []
    for entry in entries:
        key = entry["id"]
        assert entry["name"] == moves[key]["name"] and entry["src"] == f"/audio/moves/{key}.wav"
        with wave.open(str(PUBLIC / entry["src"][1:]), "rb") as wav:
            assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (1, 2, SR)
            pcm = wav.readframes(wav.getnframes())
        samples = np.frombuffer(pcm, dtype="<i2").astype(float) / 32768
        peak = np.max(np.abs(samples))
        rms = np.sqrt(np.mean(samples ** 2))
        assert samples[0] == samples[-1] == 0 and .17 <= peak < .75 and .055 < rms < .15, key
        assert abs(len(samples) / SR - entry["duration"]) < .0001, key
        digest = hashlib.sha256(pcm).digest()
        assert digest not in fingerprints, key
        fingerprints.add(digest)
        peaks.append(peak)
        levels.append(rms)
    print(f"{len(entries)} distinct move clips, {len(set(s[0] for s in scores.values()))} articulations. "
          f"Peak {min(peaks):.3f}–{max(peaks):.3f}, RMS {min(levels):.3f}–{max(levels):.3f}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Only audit the rendered files")
    args = parser.parse_args()
    moves, scores = corpus(), scorebook()
    assert moves.keys() == scores.keys(), (moves.keys() - scores.keys(), scores.keys() - moves.keys())
    if not args.check:
        DIR.mkdir(parents=True, exist_ok=True)
        entries = []
        for key, info in sorted(moves.items(), key=lambda item: item[1]["name"]):
            samples = compose(key, info, scores[key])
            with wave.open(str(DIR / (key + ".wav")), "wb") as wav:
                wav.setparams((1, 2, SR, 0, "NONE", "not compressed"))
                wav.writeframes(samples.tobytes())
            entries.append({
                "id": key, "name": info["name"], "type": info["type"], "category": info["category"],
                "context": TYPES[info["type"]][0] + " · " + CATEGORIES[info["category"]],
                "duration": len(samples) / SR, "src": f"/audio/moves/{key}.wav",
            })
        MANIFEST.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    check(moves, scores)


if __name__ == "__main__":
    main()
