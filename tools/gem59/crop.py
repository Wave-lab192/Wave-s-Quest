# Update 59: cut Wave's 8 Gemini paintings into single pictures for Codixel (tools/gem59/pixelate.js).
# Sources (not in the public repo): chars, icons, events, portrait, blueprint, vine, sheep, elah .jpg
from PIL import Image, ImageEnhance
import os, json
import sys
S = (sys.argv[1].rstrip('/') + '/') if len(sys.argv) > 1 else '/tmp/g59/src/'; O = '/tmp/g59/crops/'; os.makedirs(O, exist_ok=True)
B = {
 'icons': {
  'note': (140, 244, 340, 448), 'check': (444, 244, 644, 448), 'frog': (748, 244, 948, 448), 'clock': (1052, 244, 1252, 448),
  'link': (1356, 244, 1556, 448), 'scroll': (1660, 244, 1860, 448), 'pray': (1964, 244, 2164, 448),
  'cls_F': (196, 588, 344, 764), 'cls_B': (556, 588, 692, 764), 'cls_M': (888, 588, 1060, 764), 'cls_C': (1240, 588, 1416, 764),
  'cls_K': (1592, 596, 1768, 760), 'cls_T': (1960, 588, 2104, 764),
  'silver': (696, 900, 896, 1060), 'stone': (1088, 900, 1220, 1060), 'gem': (1428, 900, 1584, 1060),
  'ch_wooden_c': (144, 1192, 360, 1370), 'ch_silver_c': (508, 1192, 720, 1370), 'ch_golden_c': (864, 1192, 1080, 1370),
  'ch_boss_c': (1212, 1188, 1452, 1370), 'ch_chain_c': (1584, 1192, 1800, 1370), 'ch_level_c': (1944, 1192, 2156, 1370),
  'ch_wooden_o': (144, 1428, 364, 1646), 'ch_silver_o': (496, 1428, 732, 1646), 'ch_golden_o': (852, 1428, 1088, 1646),
  'ch_boss_o': (1212, 1428, 1448, 1646), 'ch_chain_o': (1576, 1428, 1804, 1646), 'ch_level_o': (1936, 1428, 2164, 1646)},
 'events': {
  'ev_advent': (152, 240, 604, 696), 'ev_tide': (796, 240, 1252, 696), 'ev_newyear': (1444, 240, 1900, 696),
  'ev_teacher': (152, 844, 604, 1296), 'ev_love': (796, 844, 1252, 1296), 'ev_holy': (1444, 844, 1896, 1296),
  'ev_songkran': (152, 1444, 604, 1900), 'ev_mother': (796, 1444, 1252, 1900), 'ev_father': (1444, 1444, 1900, 1900)},
 'chars': {
  'SHEP': (172, 248, 516, 940), 'DAVID': (1284, 328, 1564, 944), 'GOL': (1764, 236, 2208, 944),
  'SHEEP_BODY': (164, 1156, 476, 1495), 'SHEEP_HEAD': (664, 1176, 1088, 1516), 'scorpion': (1224, 1136, 1636, 1564),
  'face_silver': (1766, 1118, 2206, 1574)},
 'portrait': {'face_rune': (360, 20, 1690, 1350)},
 'blueprint': {'bp': (0, 0, 2048, 2048)},
}
P = 8
for sheet, boxes in B.items():
    im = Image.open(S + sheet + '.jpg').convert('RGB')
    for k, (x0, y0, x1, y1) in boxes.items():
        pad = 0 if k.startswith('face') or k == 'bp' else P
        c = im.crop((x0 - pad, y0 - pad, x1 + pad, y1 + pad))
        if k == 'face_rune': c = ImageEnhance.Contrast(ImageEnhance.Brightness(c).enhance(1.45)).enhance(1.25)
        c.save(O + k + '.png')
for k in ['vine', 'sheep', 'elah']:
    Image.open(S + k + '.jpg').convert('RGB').save(O + 'bg_' + k + '.png')
print(len(os.listdir(O)))
