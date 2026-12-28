"""Reads what spaces-record.cjs recorded. For each arena: how loud its echo is, how long it lasts, how unlike the others it is,
and whether an incoming ball still comes from the right side.   python3 tests/spaces-check.py OUT [OUT2 ...]"""
import sys, json, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; EDGES = [90, 180, 355, 710, 1400, 2800, 5600, 11200]
SOS = [butter(2, (a, b), 'band', fs=SR, output='sos') for a, b in zip(EDGES, EDGES[1:])]
db = lambda e: 10 * np.log10(np.maximum(e, 1e-12))
STEP = 480
def bands(x): return np.stack([np.add.reduceat(sosfilt(s, x, axis=0) ** 2, np.arange(0, len(x), STEP), axis=0) for s in SOS], 1) / STEP   # frames, bands, ears
def load(o):
    x = np.fromfile(o + '.f32', np.float32).reshape(-1, 2); P = {}
    rows = json.load(open(o + '.json')); shift = 0
    for r in rows:                                        # line the clock up on each arena's first hit
        if r['what'] == 'hit': a = int((r['at'] - .5) * SR); w = np.abs(x[a:a + SR]).max(1); shift = (a + np.flatnonzero(w > .3 * w.max())[0]) / SR - .008 - r['at']
        r['at'] += shift; P.setdefault(r['id'], []).append((r, x[int(r['at'] * SR):int((r['at'] + r['secs']) * SR)]))
    return P
def look(rows):
    o = {}; lanes = []
    for r, x in rows:
        w = r['what']; x = x[:int((r['secs'] - .25) * SR)] if w != 'ball' else x; B = bands(x); e = B.sum((1, 2)) + 1e-14
        if w in ('hit', 'far hit'):
            k = int(np.argmax(e[:40])); base = e[k:k + 5].sum(); L = B.sum(2)
            # the hit itself is over in about 0.12 s, so what follows is the place
            o[w + ' echo'] = db(e[k + 14:].sum() / base); c = np.cumsum(e[::-1])[::-1]; d = db(c / c[k + 5]); a = next(iter(np.flatnonzero(d[k:] < -5)), 0); z = np.flatnonzero(d[k:] < -25); z = z[0] if len(z) else len(d) - k - 1
            o[w + ' rings'] = max(.05, (z - a) / 100 * 3) ; o[w + ' shape'] = np.array([db(L[k + i:k + j].sum(0) / base + 1e-7) for i, j in ((8, 16), (16, 32), (32, 64), (64, 130), (130, 300))])
        elif w == 'background': o['bed'] = db(np.median(B, 0).sum(1) + 1e-9)
        elif w == 'ball':
            g = B[:, 4:6].sum(1); side = []
            for p in r['pings'][-5:]:
                i = max(0, int(p * 100) - 2); s = g[i:i + 9].sum(0); side.append(db(s[1]) - db(s[0]) if s.sum() > 1e-3 * g.max() else np.nan)
            lanes.append((r['x'], float(np.nanmean(side)), np.array([g[int(p * 100):int(p * 100) + 9].sum() for p in r['pings']])))
    o['lanes'] = [l[1] for l in lanes]; o['ball'] = np.stack([l[2] for l in lanes]); return o
R = {}; dry = None                                       # a recording made with ECHO=0, to weigh the ball against
if sys.argv[1] == '--dry': dry = look(next(iter(load(sys.argv[2]).values()))); del sys.argv[1:3]
for f in sys.argv[1:]:
    for k, v in load(f).items(): R[k] = look(v)
print(f"{'':5} {'echo after your hit':>20} {'after theirs':>13} {'rings':>7} {'ball left to right, dB between the ears':>42} {'ball over echo':>15}")
for k, o in R.items(): print(f"{k:5} {o['hit echo']:17.1f} dB {o['far hit echo']:10.1f} dB {o['far hit rings']:5.1f} s   " + ' '.join(f'{v:7.1f}' for v in o['lanes']) + f"   {(db(np.median(dry['ball'][:, -5:] / np.maximum(o['ball'][:, -5:] - dry['ball'][:, -5:], dry['ball'][:, -5:] * .001))) if dry else np.nan):12.1f} dB")
def apart(a, b):                                          # in steps an ear can just tell, echo only and with the background
    s = [np.clip(a[w + ' shape'], -45, 9) - np.clip(b[w + ' shape'], -45, 9) for w in ('hit', 'far hit')]
    e = np.sqrt(np.mean(np.square(s)) ) / 3; r = abs(np.log(a['far hit rings'] / b['far hit rings'])) / np.log(1.25); return np.hypot(e, r * .5), np.sqrt(np.mean((a['bed'] - b['bed']) ** 2)) / 3
ids = list(R); pairs = sorted((apart(R[a], R[b])[0], a, b, apart(R[a], R[b])[1]) for i, a in enumerate(ids) for b in ids[i + 1:])
print('\nMost alike by echo alone, in steps an ear can just tell (under 2 is easily confused); then by background')
for d, a, b, g in pairs[:12]: print(f'{d:5.1f} {g:5.1f}  {a} {b}')
print('median', round(float(np.median([p[0] for p in pairs])), 1), ' under 2:', sum(p[0] < 2 for p in pairs), 'of', len(pairs))
