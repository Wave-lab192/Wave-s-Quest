"""Inline css/style.css, js/art.js, js/sync.js, js/study_data.js and js/game.js into one file for the Claude artifact version.
Run from the repo root: python3 tools/build_single.py  ->  dist/quest-board.html"""
import os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
html = rd('index.html')
body = re.search(r'<body>\s*(.*?)\s*<script src="js/art.js">', html, re.S).group(1)
out = ("<title>Wave's Quest Board</title>\n<meta name=\"claude:viewport-fit-sides\" content=\"cover\">\n"
       '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
       '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&family=Press+Start+2P&display=swap">\n'
       '<style>\n' + rd('css/style.css') + '</style>\n\n' + body + '\n<script>\n' + rd('js/art.js') + rd('js/art_hd.js') + rd('js/art_gem.js') + rd('js/camp_art.js') + rd('js/sync.js') + rd('js/study_data.js') + rd('js/game.js') + rd('js/os.js') + '</script>\n')
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
open(os.path.join(ROOT, 'dist', 'quest-board.html'), 'w', encoding='utf-8').write(out)
print('dist/quest-board.html', len(out), 'bytes')
