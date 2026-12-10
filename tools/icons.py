import json
from PIL import Image
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out') + '/'
os.makedirs(D + 't', exist_ok=True)
# shared palette: every icon draws with these, an outline is added automatically
PAL = {'w':'#ffffff','l':'#d8dde6','g':'#9aa3b2','d':'#5a6272','x':'#2a2a38',
 'y':'#f6d7a8','b':'#c0844a','n':'#6b4220','Y':'#ffe27a','G':'#f2b52e','O':'#a8701a',
 'R':'#ff6a5f','r':'#d8382f','m':'#8a1a20','B':'#8fc4ff','u':'#3a78e0','U':'#1e3f8a',
 'E':'#a8ff8a','e':'#3ab84a','v':'#1e6a2a','P':'#d9a8ff','p':'#9a5ae0','q':'#5a2a90',
 'c':'#7ff6ff','C':'#1a9ac0','f':'#ffb04a','F':'#e0641a','k':'#ffaad6','K':'#e0407a','s':'#f0e6d0'}
I = {
'r1': ["","..........ll","........lgg.",".......lgd..","......lgd...","..lgggggd...",".lgnbnbnlg..","lgbnbnbnblg.","lgnbnbnbnlg.",".lgggggggl..","..lllllll..."],
'r2': ["","","........ww..",".......wwlw.","......wwlw..",".....wwlw...","....wwlw....","...wwlw.....","..wlgw......","..ggg.......","...........e","..........e."],
'r3': ["","..llllllllll",".lgdgdgdgdgl",".lgdgdgdgdgl",".llllllllll.",".lrRgulBg.l.",".l.r.u..B.l.",".lr..u..B.l.",".llllllllll.",".lgdgdgdgdgl",".lgdgdgdgdgl","..llllllllll"],
'r4': ["","....GGGG....","....lddl....","...uBBBBu...","..uBwBBBBu..","..uBwBBBBu..","..uBBBBBBu..","..uuuuuuuu..","..uBBBBBBu..","..uBBBBBBu..","..uBBBBBBu..","...uuuuuu..."],
'r5': ["","..ssssss.ss.","..sggggs.ss.","..ssssssss..","..sggggggs..","..ssssssss..","..sggggggs..","..ssssssss..","..sggggggs..","..ssssssss..","..ssssssss..","..ssssssss.."],
'r6': ["","..YYYYYYYYY.","..YGGGGGGYY.","..YYYYYYYY..","..YrrYYYYY..","..YrYrrYrY..","..YYYYYYYY..","..YrrrYrrY..","..YYYYYYYY..","..YYYYYYY...","..YYYYYY...."],
'r7': ["","","....gggg....","...glllg....","..glwwllg...","..glllllg...","...gggggg...","....gdg.....","....gdg.....","....gdg.....","....gdg.....",".....g......"],
'r8': ["",".R........R.","RRR..ll..RRR",".R.llllll.R.","..llwddlll..",".llwlldllll.",".lllldlllll.",".llllddlll..","..lllllll...","...lllll....","..d.....d..."],
'r9': ["","...dd....dd.","..dgd....dgd","..dg.dddd.gd","...dddllddd.",".....dll....",".....dll....","....dllld...","...ddd.ddd..","..gg.....gg.","..rr.....rr."],
'r10': ["","...xxxxxx...","..xYYYYYYx..","..xYxYYYYx..","..xYYxYYYx..","..xYYYxYYx..","..xxxxxxxx..","..xrxxxxRx..","..xxxxxxxx..","..xxxxxxxx..","...rr..xx...","...r....x..."],
'r30': ["","..R.........",".RR.........","..r.........","..r......u..","..rr....uu..","...rr..uu...","....rrru....",".....uuu....","....uu.r....","...uu...rr..","..BB.....RR."],
'r31': ["","...YYY.YY...","..YYGYYYYY..",".YYYYGYYGY..",".YGYYYYYYYY.","..YYYGYYGY..",".YYGYYYYYY..","..YYYYGYY...","...YYYYY....","","",""],
'r32': ["","...llllll...","...lBBBBl...","...lwBBBl...","...lwBBBl...","...lBBBBl...","...lBBBBl...","...lBBBBl...","...lBBBBl...","...lllllll..","....llll....",""],
'r33': ["","","","..dddddddd..",".dllllllll d".replace(' ',''),".dlEEwEEEld.",".dlEEEEEEld.",".dllllllld..","..dddddddd..","",""],
'r34': ["","....ffff....","...fFFFFf...","..fFwFFFFf..","..fFFkFkFf..","..fFFFkFFf..","..fFFkFkFf..","..fFFFFFFf..","..fFFFFFFf..","...ffffff...","",""],
'r35': ["","","......Y.....","...Y..Y..Y..","....Y.Y.Y...","......f.....","..YYfffffYY.","...ffYYYff..","..fYYYYYYYf.","FFFFFFFFFFFF","rrrrrrrrrrrr",""],
'r36': ["","....RRRR....","....RwRR....","....RRRR....","....uuuu....","....RRRR....","....uuuu....","....RRRRRR..","....uuuuuuu.","....RRRRRRR.","....RRRRRR..",""],
'r37': ["","..nnnnnnnn..","..nbbbbbbn..","..nbyyyybn..","..nbbbbbbn..","..nbbbbbbn..","..nbbbbbbr..","..nbbbbbbr..","..nbbbbbbn..","..nbbbbbbn..","..nnnnnnnn..",""],
'r12': ["","......Y.....",".....YGY....","......Y.....","..g.......g.","..gg.....gg.","...g.lll.g..","....lllll...","...lYlllYl..","...lllkllll.","....lllll...",".....lll...."],
'r13': ["","...l..l.....","....l..l....","..llllllll..",".lnbbbbbbl..","lllnbbbbbbll","l.lbbbbbbbl.","lllbbbbbbbll","..lbbbbbbbl.","..lbbbbbbbl.","...lllllll..",""],
'r14': ["","....GGGG....","..GG....GG..",".G..d..d..G.",".G.dGddGd.G.","G..dGGGGd..G","G..dddddd..G",".G........G.",".G........G.","..GG....GG..","....GGGG....",""],
'r15': ["","..rrrrrr....","..rRRRRr....","..rRwRRr....","..rRRRRr....","..rRYRRr....","..rYYYRr....","..rRYRRr....","..rRRRRr....","..rRr.Rr....","..rr...r....",""],
'r16': ["","..n.n.n.....","..nbnbnb....","..nbnbnbn...","..bbbbbbn.n.","..bbbbbbbnb.","..bbbbbbbbn.","..bbbbbbbn..","..bbbbbbn...","..bGGGGb....","..bbbbbb....",""],
'r17': ["","..dd....dd..","..dllllllld.","..dd....dd..","..d......d..","..d......d..","..d......d..","..d......d..","..d......d..","..d......d..",".ddd....ddd.",""],
'r18': ["","....pppp....","...pPPPPp...","..pPwPPPPp..",".pPPwPPPPPp.",".pPPPPPPPPp.","..pPPPPPPp..","...pPPPPp...","....pPPp....",".....pp.....","",""],
'r19': ["","","...xx.......","..xxxxxxxxx.","..xllllllxx.","..xlxxxxlxx.","..xlxBuxlxx.","..xlxuuxlxx.","..xlxxxxlxx.","..xllllllxx.","..xxxxxxxxx.",""],
'r38': ["","....GG......","...GYYG.....","..GYYYYG....","..GYwYYG....",".GYYYYYYG...",".GYYYYYYG...",".GGGGGGGG...","....GG......","....GG......","..xxxxxxxx..",""],
'r39': ["","..dddddddd..",".dgggggggd..",".dg.gl.gd...",".dgggggggd..",".dlggrgglld.",".dgglllggd..",".dg.gl.gd...",".dgggggggd..","..dddddddd..","..dd....dd..",""],
'r40': ["","..xxxxxxxx..",".xEEEEEEEEx.",".xE......Ex.",".xE.E..E.Ex.",".xEE.EE.EEx.",".xE......Ex.",".xEEEEEEEEx.","..xxxxxxxx..","....xxxx....","...xxxxxx...",""],
'r41': ["","...ssssss...","...ssssss...","...ssGsss...","...sGGGss...","...ssGsss...","...ssGsss...","...ssssss...","...sggggs...","...ssssss...","...ssssss...",""],
'r42': ["","","..dd....dd..",".dgd....dgd.",".dgdllllldgd",".dgdgggggdgd",".dgdllllldgd",".dgd....dgd.","..dd....dd..","","",""],
'r44': ["","....nn......","...nbbn.....","....nn......","...bbbbb....","..bbYbbbb...",".bbbGYbbbb..",".bbbbbbbbb..",".bbbbbbbbb..","..bbbbbbb...","",""],
'r11': ["","....xx......","...xxxx.....","...xYYx.....","..xYwYYx....","..xYYYYx....","..xYYYYx....","...xxxx.....","....dd......","...dddd.....","..dddddd....",""],
'r43': ["","........uu..",".......uBu..","......uBu...",".....uBu....","....lll.....","...lll......","..lll.......","..ll........",".ll.........","",""],
'r20': ["","....GGGG....","..GG....GG..",".G...R....G.",".G...RR...G.","G....RRR...G","G...ll.....G",".G.ll.....G.",".Gll......G.","..GG....GG..","....GGGG....",""],
'r45': ["","....pppp....","...pPPPPp...","..pPpPPpPp..","..pPPPPPPp..",".pPPPkPPPPp.",".pPPkkkPPPp.",".pPPPkPPPPp.","pPPPPPPPPPPp","pqqPPPPPPqqp","pp.qqqqqq.pp",""],
'r21': ["",".....Y......","....YfY.....","....fFf.....","...fFRFf....","....fFf.....","....GGG.....","....GwG.....","....GGG.....","....nGn.....","....nnn.....","....nnn....."],
'r23': ["","...gg.gg....","..gdggdgg...","..gggggggg..","..gwlgggggg.","..gglggggrg.","..gglgggrrg.","..ggggggggg.","...ggggggg..","....Rgggg...","....rrrr....",""],
'r46': ["","uuuuuuuuuuuu","uBBBBBBBBBBu","uBwwwwwwBBBu","uBwBBBBwBBBu","uBwBBBBwwwBu","uBwBBBBBBwBu","uBwwwwwwwwBu","uBBBBBBBBBBu","uuuuuuuuuuuu","",""],
'r48': ["","......F.....",".....FfF....","....FfYfF...","....fYwYf...","...FfYYYfF..","...fYYYYYf..","...FfYYYfF..","....FffF....","...dddddd...","...dllllld..",""],
'r22': ["","..GGGG......",".GYYYYG.....",".GY..YG.....",".GYYYYG.....","..GGGG......","....GG......","....GGGG....","....GG......","....GGG.....","....GG......",""],
'r24': ["","..vvvvvvvv..",".veeeeeeeev.",".veGeeeRev..",".veeeeeeeev.",".vexxxxxeev.",".vexccxxeev.",".vexxxxxeev.",".veeGeeeeev.","..vvvvvvvv..","..G.G..G.G..",""],
'r47': ["","...rr.......","..xxxxxxxxx.","..xllllllxx.","..xlxxxxlxx.","..xlxRRxlxR.","..xlxRwxlxR.","..xlxxxxlxx.","..xllllllxx.","..xxxxxxxxx.","",""],
'r25': ["","","........YY..",".......YGGY.","......YGGY..",".....YGGY...","....YGGY....","...YGGY.....","..YwGY......","..GGG.......","..Y.........",""],
'r27': ["","..RR....RR..",".RwRR..RRRR.","RRwRRRRRRRRR","RRRRRRRRRRRR","RRRRRRRRRRRR",".RRRRRRRRRR.","..RRRRRRRR..","...RRRRRR...","....RRRR....",".....RR.....",""],
'r28': ["","..........F.",".........FY.","........cc..",".......cc...","......gg....",".....gg.....","....rrr.....","...rrr......","..rrr.......",".rr.........",""],
'r49': ["","..........cw",".........clc","........clc.",".......clc..","......clc...","..G..clc....","...Gclc.....","....GG......","...nGG......","..nn..G.....",".nn........."],
'r50': ["","....xxxx....","...x....x...","..xxxxxxxx..","..xfYYYYfx..","..xYYwYYYx..","..xYYYYYYx..","..xfYYYYfx..","..xxxxxxxx..","...xxxxxx...","",""],
'r26': ["","","..G..G..G...","..GG.GG.GG..","..GGGGGGGG..","..GRGGuGGR..","..GGGGGGGG..","..YYYYYYYY..","..GGGGGGGG..","","",""],
'r29': ["","....xxxx....","...xYYYYx...","..xYYGYYYx..","..xYGGGYYx..","..xYYGYYYx..","..xYYGYYYx..","..xYYYYYYx..","...xxxxxx...","....xxxx....","",""],
'r51': ["","...uuuuuu...","..uuGGGGuu..",".uuuuuuuuuu.",".uBBBBBBBBu.",".uBBBBBBBBu.","uuBBBBBBBBuu","uBBBBBBBBBBu","uBBBBBBBBBBu","uuBBBBBBBBuu",".uu......uu.",""],
'tr1': ["","..YYYYYYYY..",".Y........Y.","Y..........Y","Y..........Y",".Y........Y.","..YYYYYYYY..","","....w.w.....",".....w......","",""],
'tr2': ["","..qqqqqqqq..",".qpPpPpPpPq.",".qPpPpPpPpq.",".qpPpPpPpPq.","qPpPpPpPpPpq","qpPpPpPpPpPq","qPpPpPpPpPpq","qpPpPpPpPpPq","qqPpPpPpPpqq",".q.qqqqqq.q.",""],
'tr3': ["","....dddd....","..ddggggdd..",".dgggFFgggd.",".dggFYYFggd.",".dgFYwYYFgd.",".dgFYYYYFgd.",".dggFYYFggd.",".dgggFFgggd.","..ddggggdd..","....dddd....",""],
'tr4': ["","....ll......","....lw......","....lll.....","....llll....","....lllll...","....lllll...","...elllll...","...eellll...","....eell....",".....ee.....",""],
'tr5': ["","..G...G...G.","..GG.GGG.GG.","..GGGGGGGGG.","..GRGGGGGRG.","..GGGGGGGGG.","..bbbbbbbbb.","..bOOOOOOOb.","..bbbbbbbbb.","..bbbbbbbbb.","",""],
'tr6': ["","....pppp....","..pp....pp..",".p...cc...p.",".p..cwwc..p.","p..cwwwwc..p","p..cwwwwc..p",".p..cwwc..p.",".p...cc...p.","..pp....pp..","....pppp....",""],
}
# armor slot icons: 1-4 are rarity tones (dark to light), 5 trim
ARM = {
'helmet': ["","...4444.....","..433332....",".43333332...",".43333332...",".4333kk32...",".433kkkk2...",".43355552...",".432...32...",".432...32...","..2.....2...",""],
'breastplate': ["","..44....44..",".43355553 34".replace(' ',''),".43333333342"[:12],".4333553332.",".4333553332.",".4333333332.","..43333332..","..43333332..","..43355332..","...444442...",""],
'belt': ["","","","","444444444444","333335553333","333335k53333","222225552222","","","",""],
'boots': ["","...4444.....","...4332.....","...4332.....","...4332.....","...4332.....","...43332....","...433332...","...4333332..","...55555555.","...22222222.",""],
'shield': ["",".4444444444.",".4333553332.",".4333553332.",".4355555532.",".4333553332.",".4333553332.","..43355332..","..43333332..","...433332...","....4332....",".....42....."],
}
def outline(rows, W=16):
    g=[list(('..'+r).ljust(W,'.')[:W]) for r in rows]; g=([['.']*W]+g+[['.']*W]*16)[:16]
    out=[r[:] for r in g]
    for y in range(16):
        for x in range(W):
            if g[y][x]=='.':
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    X,Y=x+dx,y+dy
                    if 0<=X<W and 0<=Y<16 and g[Y][X] not in '.o': out[y][x]='o'; break
    return [''.join(r) for r in out]
icons={k:outline(v) for k,v in I.items()}
arm={k:outline(v) for k,v in ARM.items()}
json.dump({'pal':PAL,'icons':icons,'armor':arm},open(D+'icons.json','w'))
P=dict(PAL); P['o']='#1a1420'
AR={'1':'#4a5568','2':'#8e9ab0','3':'#c3cddd','4':'#f2f6ff','5':'#f2b52e','k':'#1a1420'}
def draw(rows,pal,sc=5):
    im=Image.new('RGBA',(16*sc,16*sc),(46,52,80,255))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.' and ch in pal:
                c=pal[ch]; im.paste(tuple(int(c[i:i+2],16) for i in (1,3,5))+(255,),(x*sc,y*sc,x*sc+sc,y*sc+sc))
    return im
ims=[draw(v,P) for v in icons.values()]+[draw(v,dict(AR,o='#1a1420')) for v in arm.values()]
cols=12; sh=Image.new('RGBA',(cols*84,((len(ims)+cols-1)//cols)*84),(0,0,0,255))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*84,(i//cols)*84))
sh.save(D+'t/icons_preview.png'); print('ok',len(icons),len(arm))
