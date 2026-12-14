"""Render tema dan efek orisinal Menara JTK. Perlu numpy serta imageio-ffmpeg."""
import io
import subprocess
import wave
from pathlib import Path

import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

ROOT = Path(__file__).resolve().parents[2] / 'public/audio'
RATE = 32000
rng = np.random.default_rng(45)


def synth(duration, pitch, color, slide=0):
    t = np.arange(round(duration * RATE)) / RATE
    freq = 440 * 2 ** ((pitch - 69) / 12)
    a = 2 * np.pi * freq * (t + slide * t**2 / (2 * duration))
    attack = np.minimum(1, t / (.055 if color == 'pad' else .006))
    release = np.clip((duration-t) / min(.095, duration*.38), 0, 1)
    if color == 'chime':
        y = np.sin(a) + .23*np.sin(2.01*a) + .08*np.sin(4.02*a)
    elif color == 'pad':
        y = .48*np.sin(a) + .27*np.sin(1.004*a) + .24*np.sin(2*a)
    elif color == 'bass':
        y = np.tanh(2*np.sin(a)+.32*np.sin(2*a))
    elif color == 'dust':
        y = np.convolve(rng.normal(0, 1, len(t)), [.33]*3, mode='same')
    elif color == 'drum':
        y = np.sin(a + 18*(1-np.exp(-t*52)))
    else:
        y = .68*np.sin(a)+.26*np.sin(3*a)+.12*np.sin(5*a)
    decay = {'drum': 18, 'pad': .55, 'bass': 2, 'dust': 12}.get(color, 4)
    return y * attack * release * np.exp(-t * decay)


def encode(track, name, music=False):
    track *= (.62 if music else .67) / np.max(abs(track))
    out = io.BytesIO()
    with wave.open(out, 'wb') as w:
        w.setparams((1, 2, RATE, 0, 'NONE', 'NONE'))
        w.writeframes((track * 32767).astype('<i2').tobytes())
    if not music:
        (ROOT / f'sfx/mt-{name}.wav').write_bytes(out.getvalue())
        return
    subprocess.run([get_ffmpeg_exe(), '-loglevel', 'error', '-y', '-i', 'pipe:0',
                    '-c:a', 'libvorbis', '-q:a', '5', str(ROOT / f'music/menara-{name}.ogg')],
                   input=out.getvalue(), check=True)


def sfx(name, seq, step, voice, bend=0):
    data = np.zeros(round((len(seq)*step+.38)*RATE))
    for i, key in enumerate(seq):
        note = synth(step+.34, key, voice, bend)
        a = round(i * step * RATE)
        data[a:a+len(note)] += note
        if name in ('hit', 'vault', 'door', 'lift', 'reflect'):
            data[a:a+3200] += synth(.1, 38, 'dust') * .26
    encode(data, name)


def theme(name, bpm, roots, motif):
    beat = 60 / bpm
    length = round(beat * 64 * RATE)
    data = np.zeros(length)

    def note(pos, dur, pitch, color, volume):
        sound = synth(dur*beat, pitch, color) * volume
        idx = round(pos*beat*RATE) % length
        n = min(len(sound), length - idx)
        data[idx:idx+n] += sound[:n]
        if n < len(sound):
            data[:len(sound)-n] += sound[n:]

    boss = name == 'eigen'
    for i in range(16):
        bar = 4*i
        root, third = roots[i % 8]
        chord = [0, third, 7, 12, 14, 12+third, 19]
        for k in chord[:3]:
            note(bar, 4.1, root+12+k, 'pad', .13)
        for j in range(8):
            pos = bar+j*.5
            if j in (0, 4) or (boss and j % 2):
                note(pos, .46 if boss else 1.6, root if j < 5 else root+7, 'bass', .21)
            if j in (0, 4) or (boss and j==7):
                note(pos, .44, 36, 'drum', .37 if boss else .2)
            if j%2 or boss:
                note(pos, .21, 45, 'dust', .04 if not boss else .07)
            if j in (2,6) and boss:
                note(pos, .38, 52, 'dust', .18)
            if j%2 == 0 or i>=8:
                key = root+12+chord[[0,2,1,3,2,4,3,1][j]]
                note(pos, 1.1, key, 'reed' if boss else 'chime', .13)
            m = motif[(j + (i%4)*8) % len(motif)]
            if m is not None and (i%4 != 3 or j < 6):
                key = root+24+chord[m]
                note(pos, 1.42, key, 'reed' if boss else 'chime', .23)
                note(pos+.75, .85, key, 'chime', .055)
        if i in (7,15):
            note(bar+3, .95, roots[0][0]+31, 'chime', .18)
    encode(data, name, True)


if __name__ == '__main__':
    sfx('door', [43,55], .12, 'bass', -.22)
    sfx('wrong', [59,54], .11, 'reed', -.13)
    sfx('vault', [43,50,55,62], .16, 'bass', .1)
    sfx('spl', [60,64,67,72], .12, 'chime')
    sfx('lift', [40,47,52,59,64], .19, 'reed', .46)
    sfx('rank', [55,62,67,71,74], .1, 'chime')
    sfx('altar', [69,76,81], .24, 'chime')
    sfx('beam', [60,72,76], .18, 'reed', 1.3)
    sfx('reflect', [53,72,52], .22, 'reed', -.55)
    sfx('eigen', [48,60,67,72], .07, 'bass', .4)
    sfx('hit', [49,38], .07, 'drum', -.35)
    sfx('win', [60,64,67,72,79,76,79,84], .1, 'chime')
    theme('lab', 92, [(38,3),(34,4),(41,4),(36,4),(38,3),(43,3),(34,4),(33,4)],
          [2,None,3,None,None,1,2,None,0,None,None,2,1,None,None,None])
    theme('langit', 112, [(36,4),(43,4),(45,3),(40,3),(41,4),(36,4),(38,3),(43,4)],
          [3,None,2,1,2,None,4,None,5,None,None,4,3,None,1,2])
    theme('eigen', 148, [(40,3),(40,3),(36,4),(38,4),(40,3),(43,4),(36,4),(35,4)],
          [0,2,None,3,2,0,None,1,2,None,3,4,5,None,4,2])
