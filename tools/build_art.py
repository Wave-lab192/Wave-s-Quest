"""Rebuild js/art.js from the sprite tools.

Run from the repo root:
    pip install pillow numpy
    python3 tools/art32.py && python3 tools/art64.py && python3 tools/icons.py && python3 tools/foes.py
    python3 tools/build_art.py

It refreshes the Knight (KNIGHT64), the weapons (WEAP_ART) and the hand-drawn enemies (ENEMY_EXTRA).
The older enemies (ENEMY_ART) and relic icons (RELIC_ICONS) are kept exactly as they are in js/art.js.
Preview sheets land in tools/out/t/ so you can look before you rebuild.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ART = os.path.join(HERE, '..', 'js', 'art.js')
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('"', "'")
A = json.load(open(os.path.join(OUT, 'art64.json'))); F = json.load(open(os.path.join(OUT, 'foes.json')))
new = {
    'KNIGHT64': J(A['K']),
    'WEAP_ART': J({k: {'rows': v['rows'], 'map': v['map']} for k, v in A['W'].items()}),
    'ENEMY_EXTRA': J({k: {'art': v['art'], 'art2': v['art2'], 'map': v['map'], 'pal': v['pal']} for k, v in F.items()}),
}
s = open(ART).read()
for name, val in new.items():
    s, n = re.subn(r'^WQ_ART\.%s = .*;$' % name, lambda m: 'WQ_ART.%s = %s;' % (name, val), s, flags=re.M)
    print(name, 'updated' if n else 'NOT FOUND')
open(ART, 'w').write(s)
