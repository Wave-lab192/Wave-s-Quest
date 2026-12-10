import json
from PIL import Image
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(D + 't', exist_ok=True)
KN = [
"..............ppp",
"...........pppPpp",
"..........pPP.sssss",
".........pP..swwssss",
".........P..swwsssssS",
"............swssssssSS",
"............sSSSSSSSSS",
"............skkkkkkeek",
"............skkkkkkeek",
"............sSSSSSSSSS",
".............sssssSSS",
"..............SSSSS",
"........ggggssttttsgggg",
".......gwwsgsstcctsgwwsg",
"...hhhhgssssstcccctssssg",
"..hhhhhhgsSSstttcttsSsss",
"..hhhchhhgSSsttttcttSSss",
"..hhcccchhSSstttcttt.sss",
"..hhhchhhh.SStttttttt.ss",
"..hhhchhhh..TTTTTTTT..ss",
"...hhchhh...gggglggg",
"....hhhh....tTTTTTTt",
".....hh.....ttT..Ttt",
"............ss....ss",
"............sS....sS",
"............sS....sS",
"............sw....sw",
"............sS....sS",
"...........llll..llll",
"...........lllll.lllll",
"...........lllll.lllll",
]
KPAL = {'o':'#0d0f1a','s':'#b7c3d6','S':'#7a879e','w':'#eef4ff','k':'#0d0f1a','e':'#5df2ff','g':'#f2c14e','t':'#3b6fd8','T':'#26479a','h':'#2a3f8f','c':'#f2c14e','l':'#7a4a1a','p':'#e04141','P':'#9a1f2a'}
BOSS = {
'gatekeeper': (False, {'a':'#a3abbd','b':'#6d768c','c':'#f5c542','e':'#ffe27a','w':'#ffffff','k':'#1a1d28'}, [
"........cccccccc","......cc........",".....c.....aaaaa",".....c....awwaaa","..........aaaaaa",".........abbbbbb",".........abkkkkk",".........abkeekk",".........abkkkkk",".........abbbbbb","..........aaaabb","...........aaaaa","...aaaaa..cccccc","..awwaaab.aaaaaa",".aaaaaaabaaaabbb",".abbbbbabaaabbcb",".abbbbbabaaabccc",".aaaaaaabaaabbcb","..aabbaa.aaabbcb","..aa..aa.abbbbbb","..ab..ab.aaaaaaa","..ab..ab.cccccc.","..aa..aa.abbbbbb","..cc..cc.abbbbbb","..........abbaa.","..........abbaa.","..........abbaa.","..........aaaaa.",".........aabbaa.",".........aaaaaa.","........aaaaaaa."]),
'wyrm': (True, {'a':'#3b2d78','b':'#5a45a0','c':'#b48cff','e':'#ff4d63','w':'#f4f0ff','k':'#0b0816'}, [
"a...............","aa..............","aaa.........b...",".aaa.......bb...",".aaaa.....bbb...","..aaaa...bbbbbbb","..aaaaa.bbbbbbbb","...aaaaabbbbbbbb","a..aaaabbbeebbbb","aa..aaabbbbbbbbb","aaa..aabbbbbbbbb","aaaa..abbbwbwbwb","aaaaa..bbbbbbbbb",".aaaaa..bbbbbbbb","..aaaaa..bbccccc","...aaaa..bbccccc","....aaa.bbbccccc",".....aa.bbbccccc","......a.bbbbcccc","........bbbbcccc",".......bbbbbbccc",".......bb.bbbbcc","......bbb..bbbbb","......bb....bbbb",".....bbb.....bbb"]),
'leviathan': (False, {'a':'#8c99a6','b':'#5b6670','c':'#ff8a2b','e':'#ff6a2b','w':'#d8e0e8','k':'#22262b'}, [
"...............e","...............a",".........aaaaaaa","........abbbbbbb","........abwbbwbb","........abbbbbbb","........abeeeeee","........abbbbbbb","........abkbkbkb",".........aaaaaaa",".aaaaaa...bbbbbb","abwbbwba.aaaaaaa","abbbbbbaabbbbbbb","abbbbbbaabbkkkkk","aaaaaaaaabbkceee",".abba...abbkceee",".abba...abbkkkkk",".abba...abbbbbbb",".akka...aaaaaaaa","akkkka..abbbbbbb","akccka..abwbbwbb",".akka...aaaaaaaa",".........abbb...",".........abbb...","........aabbbb..","........abbbbb..",".......aakkkkaa.",".......akkkkkka.",".......aaaaaaaa."]),
'hydra': (False, {'a':'#2f7048','b':'#58b072','c':'#c9f27a','e':'#ffe23d','w':'#f2ffe0','k':'#0a1612'}, [
"...........aaaaa","..........abbbbb",".aaaa.....abebbb","abbbba....abbbbb","abebba....awbwbw","abbbbba...abbbbb",".wbwbba....abbbb","..abbba....abbbb","...abba.....abbb","....abba....abbb",".....abba...abbb","......abba..abbb",".......abbaabbbb","........abbbbbbb","......aaabbbbbcc",".....abbbbbbbccc","....abbbbbbbcccc","...abbbbbbbbcccc","..abbbbbbbbbcccc","..abbbbbbbbbbccc",".abbbbbbbbbbbbcc",".abbbabbbbbbbbbb",".abba.abbbbbbbbb",".abba..abbbbbbbb","abbba..abbbbbbbb","aaaa...aaaaaaaaa"]),
'mimic': (False, {'a':'#7a4812','b':'#b8732a','c':'#ffd23d','e':'#ff4d63','w':'#fff6dc','k':'#1a0b10','r':'#e0406a'}, [
"...c....c....c..","...cc..ccc..ccc.","...ccccccccccccc","...ccccecccceccc","...ccccccccccccc",".aaaaaaaaaaaaaaa","abbbbbbbbbbbbbbb","abccbbbbbbbbbbbb","abbbbbbbbbbbbbbb","aaaaaaaaaaaaaaaa","awawawawawawawaw","akkkkkkkkkkkkkkk","akkkeekkkkkkkkkk","akkkeekkkkkkkkkk","akkkkkkkkkkkrrrr","akkkkkkkkkrrrrrr","awawawawawawawaw","aaaaaaaaaaaaaaaa","abbbbbbbbbbbbbbb","abccbbbbbbbbbccc","abbbbbbbbbbbcckk","abbbbbbbbbbbcckk","abbbbbbbbbbbbccc","abbbbbbbbbbbbbbb","aaaaaaaaaaaaaaaa","aa.c..c.........","..cc.ccc........"]),
'void': (True, {'a':'#6a4fe0','b':'#33268f','c':'#37e6ff','e':'#9ffcff','w':'#ffffff','k':'#04020c'}, [
"...............e","..............ab",".............abb","......c.....abbb","......c....abbbb","..........abbbbb",".........abbbbbb","........abbbbbcc",".......abbbbbccc","......abbbbbkkkk",".....abbbbbkwwww","....abbbbbkwwwww","...abbbbbkwwweee","..abbbbbbkwwwekk","..abbbbbbkwwwekk","...abbbbbkwwweee","....abbbbbkwwwww",".....abbbbbkwwww","......abbbbbkkkk",".......abbbbbccc","........abbbbbcc",".........abbbbbb","..........abbbbb","...c.......abbbb","...c........abbb",".............abb","..............ab","...............e","................","..cc............"]),
}
ENEMY = {
'locust': (True, {'a':'#5b6b1f','b':'#9bb33a','c':'#d9f06a','e':'#ff3b3b','w':'#cfe9ff','k':'#10140a'}, ["..........a.....","...........a....","............aaaa","...........abbbb","...........abebb","..ww.......abbbb",".wwww....aabbbbb","wwwwww..abbbbbcc",".wwwwwwabbbbbccc","..wwwwabbbbbbccc","...www.abbbbbccc",".......abbbbbbcc","......a.abbbbbbb",".....a...a.....a","....a.....a....."]),
'frog': (False, {'a':'#2f7a3a','b':'#5cc46b','c':'#d9f5a6','e':'#ffe23d','w':'#ffffff','k':'#3a0f14'}, ["..........aaa...",".........abebb..",".........abbbb..","........abbbbbbb",".......abbbbbbbb","......abbbbbbbbb","......abkkkkkkkk","......abbbbbbbbb",".....abbbbbccccc","....abbbbbbccccc","...aabbbbbbccccc","..aabba.abbbbbbb",".aaaaa..aaaaaaaa"]),
'gnat': (True, {'a':'#6b5a8a','b':'#a493c9','c':'#e3d9ff','e':'#ffffff','w':'#dff3ff','k':'#2a2240'}, ["..ww............",".wwww...........",".wwwww....aaaaaa","..wwwww..abbbbbb","...wwwwwabbkebbb","....wwwabbbbbbbb",".......abbbbbkkk","........abbbbbbb",".........aaaaaaa",".........a.....a"]),
'idol': (False, {'a':'#8a5a1c','b':'#c98a36','c':'#ffd23d','e':'#ff4d2b','w':'#ffe6b0','k':'#3a2408'}, [".........aaaaaaa","........abbbbbbb","........abwbbbbb","........abkebbbb","........abbbbbbb","........abbkkkkk",".........abbbbbb","......aaaaaaaaaa",".....abbbbcbbbbb",".....abbbbbcbbbb",".....abbbbbbbbbb","......abbbbbbbbb",".......abbbbbbbb","......aaaaaaaaaa",".....acccccccccc",".....aaaaaaaaaaa"]),
'wisp': (True, {'a':'#2a6fd8','b':'#6cb4ff','c':'#d6ecff','e':'#ffffff','w':'#ffffff','k':'#0a1a3a'}, ["..............a.",".............ab.","............abb.","...........abbbb","..........abbbbb",".........abbbbbb","........abbbbbbb","........abbebbbb","........abbebbbb","........abbbbbbb",".........abbbbbb","..........abbbcc","...........abccc","..........a.abcc",".........a...abc","........a.....ab"]),
'phantom': (True, {'a':'#5a6378','b':'#9aa6bf','c':'#ffc933','e':'#7a4a00','w':'#ffffff','k':'#1a1d28'}, ["..........aaaaaa",".........abbbbbb","........abbbbbbb",".......abbbbbbbb",".......abbcccbbb",".......abccecbbb",".......abbcccbbb",".......abbbbbbbb",".......abbbbkkkk",".......abbbbbbbb",".......abbbbbbbb",".......abbbbbbbb",".......abbbbbbbb",".......aba.aba.a"]),
'shield': (False, {'a':'#8a2a1a','b':'#c0563a','c':'#d9a441','e':'#ffe27a','w':'#f0c9a0','k':'#2a0f08'}, ["...........c.c.c","...........ccccc","..........abbbbb","..........awwwww","..........awewww","..........awwwww","......aaaaaaaaaa",".....abbbbaccccc",".....abbbbacccec",".....abbbbacccee",".....abbbbacccee",".....awwbbaccccc",".....aww.baccccc",".........aaccccc","..........abbbab","..........abb..a"]),
'spear': (False, {'a':'#3a3f5a','b':'#6a7090','c':'#c0c8d8','e':'#ff4d63','w':'#e8c9a0','k':'#10121c'}, ["....c...........","...ccc..........","....a.....aaaaaa","....a....abbbbbb","....a....abkebbb","....a....abbbbbb","....a.....abbbbb","....a..aaaaaaaaa","....awwbbbbbcbbb","....a.abbbbbcbbb","....a.abbbbbbbbb","....a..abbbbbbbb","....a..aaaaaaaaa","....a...abbb....","....a...abbb....","....a...aaaa...."]),
'rat': (False, {'a':'#5a5560','b':'#9a94a3','c':'#d8cfe0','e':'#ff4d63','w':'#ffd23d','k':'#1a1820'}, ["..........aa....",".........abba...",".........abba...","..........aaaaaa",".........aabbbbb","........aabebbbb","........abbbbbbb","........abbbbbbk",".......aabbbbbbb","......aabbbbbccc",".....aabbbbbcccc",".....abbbbbbcccc","....aabbbbbbbccc","....abbaabbbbbbb","...aaa..aaaaaaaa"]),
'moth': (True, {'a':'#3a2a5a','b':'#7a5ab0','c':'#5df2ff','e':'#5df2ff','w':'#ffffff','k':'#140c24'}, ["...........a....","............a...",".aaaa.......aaaa","abbbbaa....abbbb","abccbbba...abebb","abcwcbbba..abbbb","abccbbbbbaabbbbb",".abbbbbbbbabbbbb","..abbbbbbbabbccc","...abbbbbabbcccc","..abbccbbabbcccc",".abbcwcbbaabbccc",".abbbccbba.abbbb","..abbbbba...abbb","...aaaaa.....aaa"]),
'golem': (False, {'a':'#7a4a2a','b':'#b8784a','c':'#d9a070','e':'#ffe23d','w':'#dff3ff','k':'#2a160a'}, ["..........aaaaaa",".........abbbbbb",".........abccccc",".........abcebbb",".........abccccc",".........abbkkkk","....aaaaaaaaaaaa","...abbbbbabbbbbb","...abbbbbabbcccc","...abbbbbabbcwww","...abbbbbabbcwww","...aabbbaabbcccc","....abbba.abbbbb","....abbba.abbbbb","..........abba..","..........abba..",".........aaaaa.."]),
'serpent': (False, {'a':'#1a5a2a','b':'#3aa84a','c':'#c9f27a','e':'#d6ff3a','w':'#ffffff','k':'#0a1a0a'}, ["...........aaaaa","..........abbbbb","..........abebbb","..........abbbbb","...........abbbb","............abbb","...........abbbb","..........abbccc",".........abbcccc","......aaabbbbbbb","....aabbbbbbbbbb","...abbbcccccccbb","..abbcccccccccbb","..abbbbbbbbbbbbb","...aaaaaaaaaaaaa"]),
'giant': (False, {'a':'#5a3a2a','b':'#a8704a','c':'#d9a441','e':'#ff4d2b','w':'#f4ead2','k':'#1a0a05'}, [".........aaaaaaa","........abbbbbbb","........abbebbbb","........abbbbbbb","........abbkkkkk",".........abwkwkw","...aaaaaaaabbbbb","..abbbbbbbbbbbbb",".abbbbbbbbbcbbbb",".abbbbbbbbbcccbb",".abbaabbbbbbbbbb",".abba.abbbbbbbbb",".abba.aaaaaaaaaa",".acca..abbbbbbbb",".......abbbb....",".......abbbb....","......aaaaaa...."]),
'pharisee': (False, {'a':'#3a2a6a','b':'#6a4ab0','c':'#f2c14e','e':'#ff4d63','w':'#f0d8b8','k':'#140a24'}, ["...........acccc","...........acccc","..........aacccc","..........abbbbb","..........awwwww","..........awewww","..........awwwww","...........awwww","........aaaaaaaa",".......abbbbbbbb","......abbbbbcccc",".....abbbbbbbbbb",".....abbbbbbbbbb","....abbbbbbbbbbb","....abbbbbbbbbbb","...aaaaaaaaaaaaa"]),
'champion': (False, {'a':'#b8c2d6','b':'#e8eef8','c':'#f5c542','e':'#ff4d63','w':'#ffffff','k':'#1a1d28'}, ["..........c.c.c.","..........cccccc",".........awwwwww",".........awkkkkk",".........awkeekk",".........awwwwww","....aaaaaaaaaaaa","...awwwwaawwwwww","...awccwaawwcwww","...awwwwaawcccww","....aaaaaawwcwww","....aww..awwwwww","....aww..aaaaaaa","....acc..accccc.","..........awww..","..........awww..","..........awww..",".........aaaaa.."]),
}
WEAP = {
'sword': ["...m...","..mwm..","..mwm..","..mwm..","..mwm..","..mwm..","..mwm..","..mwm..","..mwm..",".ggggg.","...h...","...h...","...g..."],
'great': ["...m...","..mwm..",".mmwmm.",".mmwmm.",".mmwmm.",".mmwmm.",".mmwmm.",".mmwmm.",".mmwmm.",".mmwmm.","ggggggg","...h...","...h...","...h...","...g..."],
'hammer': ["mmmmmmm","mwwwwwm","mmmmmmm","...h...","...h...","...h...","...h...","...h...","...h...","...h...","...h...","...g..."],
'club': ["..ww...",".wwww..",".wwww..","..www..","..www..","...ww..","...ww..","...hh..","...h...","...h...","...h..."],
'spear': ["...m...","..mwm..","..mwm..",".mmhmm.","mmmh...","mwmh...","mmmh...","...h...","...h...","...h...","...h...","...h...","...h...","...h...","...g..."],
'sling': ["..e....",".h.h...",".h.h...","..hh...","..h....","..h....","..h....","..h...."],
'staff': ["..hhh..",".h...h.",".h.....","..h....","..h....","..h....","..h....","..h....","..h....","..h....","..h....","..h....","..h....","..h....","..h...."],
'trowel': ["..mmm..",".mmwmm.",".mmwmm.",".mmwmm.","..mwm..","..mwm..","..mwm..","..mwm..",".ggggg.","...h...","...h...","...g..."],
}
def outline(rows, W):
    H=len(rows); g=[list(r.ljust(W,'.')[:W]) for r in rows]
    out=[r[:] for r in g]
    for y in range(H):
        for x in range(W):
            if g[y][x]=='.':
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    X,Y=x+dx,y+dy
                    if 0<=X<W and 0<=Y<H and g[Y][X] not in '.o':
                        out[y][x]='o'; break
    return [''.join(r) for r in out]
def mirror(h): return [r.ljust(16,'.')[:16]+r.ljust(16,'.')[:16][::-1] for r in h]
def place(rows, floater, H=32):
    rows=[r for r in rows]
    pad=H-len(rows)
    if pad<0: raise Exception('too tall')
    top = pad//2 if floater else pad
    rows=['.'*32]*top+rows+['.'*32]*(pad-top)
    return rows
def full(rows, floater):
    m=mirror(rows); m=place(m,floater); return outline(m,32)
for r in KN: assert len(r)<=32,r
for k,(f,p,h) in list(BOSS.items())+list(ENEMY.items()):
    for r in h: assert len(r)<=16,(k,r,len(r))
K = outline(place([r.ljust(32,'.') for r in KN],False),32)
out={'K':K,'KPAL':KPAL,'B':{},'E':{},'W':{}}
for k,(f,p,h) in BOSS.items(): p=dict(p); p['o']='#0b0d14'; out['B'][k]={'art':full(h,f),'pal':p}
for k,(f,p,h) in ENEMY.items(): p=dict(p); p['o']='#0b0d14'; out['E'][k]={'art':full(h,f),'pal':p}
for k,h in WEAP.items(): out['W'][k]=outline(['.'+r.ljust(7,'.')+'.' for r in ['.......']+h+['.......']],9)
json.dump(out,open(D+'art32.json','w'))
def draw(rows,pal,sc=4,W=32):
    im=Image.new('RGBA',(W*sc,len(rows)*sc),(40,44,70,255))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.' and ch in pal:
                c=pal[ch].lstrip('#'); col=tuple(int(c[i:i+2],16) for i in (0,2,4))+(255,)
                im.paste(col,(x*sc,y*sc,x*sc+sc,y*sc+sc))
    return im
ims=[draw(K,KPAL)]+[draw(v['art'],v['pal']) for v in out['B'].values()]+[draw(v['art'],v['pal']) for v in out['E'].values()]
wp={'m':'#d6dde8','w':'#ffffff','g':'#f2c14e','h':'#7a4a1a','e':'#ff8a2b','o':'#0b0d14'}
ims+= [draw(v,wp,4,9) for v in out['W'].values()]
sh=Image.new('RGBA',(8*136,3*136),(0,0,0,255))
for i,im in enumerate(ims): sh.paste(im,((i%8)*136,(i//8)*136))
sh.save(D+'t/art32_preview.png'); print('ok', len(ims))
