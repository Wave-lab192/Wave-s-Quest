# Remove the painted vine from Wave's vineyard so the game can grow its own vine on top.
# Every terrace row is filled again from a vine-free strip of the same row (furrows run sideways, so this looks seamless).
import numpy as np
from PIL import Image
im = Image.open('/tmp/g59/crops/bg_vine.png').convert('RGB').resize((640, 480), Image.LANCZOS)
a = np.asarray(im).copy()
k = 480 / 825
def fill(y0, y1, x0, x1, s0, s1, lift=None, gain=True):
    for y in range(int(y0 * k), int(y1 * k)):
        sy = y - int(lift[1] * k) if lift and y >= int(lift[0] * k) else y
        src = a[sy, s0:s1].copy(); n = s1 - s0
        m = src.reshape(-1, 3).mean(0) + 1
        gL = b[y, x0 - 6:x0].mean(0) / m if x0 >= 6 and gain else np.ones(3)
        gR = b[y, x1:x1 + 6].mean(0) / m if x1 <= 634 and gain else gL
        for x in range(x0, x1):
            j = (x - x0) % (2 * n); u = (x - x0) / max(1, x1 - x0 - 1)
            a[y, x] = np.clip(src[j if j < n else 2 * n - 1 - j] * (gL * (1 - u) + gR * u), 0, 255)
b = a.copy()
fill(118, 256, 125, 590, 500, 590, (200, 60))
fill(326, 508, 30, 588, 0, 30, (440, 70))
fill(574, 732, 80, 580, 0, 80, (655, 60))
fill(256, 330, 200, 455, 75, 200, gain=False)
fill(508, 574, 200, 455, 75, 200, gain=False)
fill(732, 825, 200, 455, 75, 200, gain=False)
Image.fromarray(a).save('/tmp/g59/crops/bg_vine_clean.png')
