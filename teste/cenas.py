# Cenas originais dos temas, desenhadas por código (1600x900)
import random, math
O='/home/claude/rota/ui/img/'
W,H=1600,900
def svg(n,d,b): open(O+n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMid slice"><defs>{d}</defs>{b}</svg>')
def lg(i,*st,x=0,y=1): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x}" y2="{y}">'+''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o,c,a in [(s+(1,))[:3] for s in st])+'</linearGradient>'
def rg(i,*st,cx=.5,cy=.5,r=.5): return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">'+''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o,c,a in [(s+(1,))[:3] for s in st])+'</radialGradient>'
def onda(y,a,l,f,c,op=1):
    p=f'M-50 {H} L-50 {y}';x=-50
    while x<W+l: p+=f' q{l/4} {-a} {l/2} 0 t{l/2} 0';x+=l
    return f'<path d="{p} V{H} Z" fill="{c}" opacity="{op}" transform="translate({-f} 0)"/>'
# --- Alto Mar
R=random.Random(4)
d=lg('c',(0,'#0b2f3f'),(.42,'#1f6a72'),(.68,'#e08a52'),(.76,'#f4c07a'))+rg('s',(0,'#fff1c9'),(.22,'#ffd98d'),(.3,'#ffb765',.5),(1,'#ff9d4d',0))+lg('v',(0,'#f0dfc0'),(1,'#b98f63'))+lg('vr',(0,'#d2503c'),(1,'#8f2b25'))
b=f'<rect width="{W}" height="{H}" fill="url(#c)"/><circle cx="1090" cy="600" r="420" fill="url(#s)"/>'
for x,y,w,o in((180,170,420,.16),(620,250,340,.13),(1180,150,460,.17),(860,360,300,.18),(1320,330,300,.2),(80,380,380,.12)):
    b+=f'<g fill="#fff2d8" opacity="{o}"><rect x="{x}" y="{y}" width="{w}" height="16" rx="8"/><rect x="{x+60}" y="{y-20}" width="{w*.55}" height="16" rx="8"/><rect x="{x+110}" y="{y+20}" width="{w*.6}" height="12" rx="6"/></g>'
b+=onda(636,8,190,20,'#2b6f78',.9)
def vela(x,y,w,h,f): return f'<path d="M{x-w/2} {y} Q{x} {y+10} {x+w/2} {y} Q{x+w/2+h*.32} {y+h*.55} {x+w/2+6} {y+h} Q{x} {y+h*.82} {x-w/2-6} {y+h} Q{x-w/2+h*.22} {y+h*.5} {x-w/2} {y}Z" fill="url(#{f})"/>'
n='<g transform="translate(1130 180) scale(1.12)">'
for x,t,z in((-150,96,300),(10,20,300),(150,84,300)): n+=f'<rect x="{x-4}" y="{t}" width="8" height="{390-t}" fill="#2a1a14"/>'
n+=vela(-150,120,96,70,'v')+vela(-150,202,128,106,'v')+vela(10,50,104,76,'v')+vela(10,138,150,98,'vr')+vela(10,250,170,92,'v')+vela(150,108,92,70,'v')+vela(150,190,120,112,'v')
n+='<path d="M10 18 q34 -12 62 2 q-22 10 -8 22 q-28 -10 -54 0Z" fill="#c9412f"/><path d="M-214 330 L-360 250 L-352 246 L-190 318Z" fill="#2a1a14"/><path d="M-344 254 L-154 130 L-196 318Z" fill="url(#v)" opacity=".92"/>'
n+='<path d="M-232 338 Q-60 372 172 344 L236 292 L262 300 Q244 420 186 452 L-150 452 Q-214 418 -232 338Z" fill="#3a2118"/><path d="M-226 352 Q-60 388 246 340 L244 354 Q-60 402 -220 368Z" fill="#c68a4a"/><g fill="#170c09">'+''.join(f'<rect x="{x}" y="{398-abs(x)*.03}" width="20" height="16" rx="2"/>' for x in range(-150,190,46))+'</g></g>'
b+=n+onda(690,16,260,70,'#17525e')+onda(740,20,320,150,'#0f3f4d')+onda(800,24,400,40,'#0a2d3a')
for x,y,q in((640,300,1),(720,340,.7),(590,360,.6),(1480,240,.8)): b+=f'<path d="M{x-26*q} {y} q{13*q} {-16*q} {26*q} 0 q{13*q} {-16*q} {26*q} 0" fill="none" stroke="#0b2530" stroke-width="{4*q}" stroke-linecap="round"/>'
svg('mar',d,b)
# --- Noite de Ninjas
d=lg('c',(0,'#070d14'),(.6,'#10222b'),(1,'#1b3a3a'))+rg('l',(0,'#f6f1d8'),(.7,'#e9dfb4'),(1,'#d8ca95'))+rg('h',(0,'#cfe0b8',.34),(1,'#cfe0b8',0))+lg('b',(0,'#0c1a16'),(.5,'#22443a'),(1,'#0a1512'),x=1,y=0)
b=f'<rect width="{W}" height="{H}" fill="url(#c)"/><circle cx="1120" cy="300" r="430" fill="url(#h)"/><circle cx="1120" cy="300" r="168" fill="url(#l)"/>'
b+='<path d="M940 330 q90 -22 190 0 t210 -6 l0 16 q-110 20 -210 6 t-190 0Z M1060 236 q70 -14 150 0 l0 9 q-80 12 -150 0Z" fill="#10222b" opacity=".55"/>'
b+='<path d="M0 640 L200 520 L360 610 L560 470 L760 610 L930 540 L1120 640 L1330 530 L1600 650 V900 H0Z" fill="#0d1c22"/>'
def telh(x,y,w,h): return f'<path d="M{x-w/2-44} {y+h} Q{x-w/2} {y+h-8} {x-w*.26} {y} L{x+w*.26} {y} Q{x+w/2} {y+h-8} {x+w/2+44} {y+h} Q{x+w/2+16} {y+h+12} {x+w/2-8} {y+h+10} L{x-w/2+8} {y+h+10} Q{x-w/2-16} {y+h+12} {x-w/2-44} {y+h}Z"/>'
b+='<g fill="#05090c">'
y=360
for w in(120,160,204,252): b+=telh(1240,y,w,44)+f'<rect x="{1240-w*.36}" y="{y+50}" width="{w*.72}" height="46"/>';y+=92
b+='<path d="M1237 270 h6 v96 h-6Z"/><circle cx="1240" cy="284" r="8"/><circle cx="1240" cy="306" r="6"/><rect x="0" y="742" width="1600" height="158"/></g><g fill="#f2b35c">'
y=360
for w in(120,160,204,252):
    for k in(-1,0,1): b+=f'<rect x="{1240+k*w*.22-7}" y="{y+62}" width="14" height="22" opacity=".85"/>'
    y+=92
b+='</g>'
R=random.Random(9)
for x,w in((70,34),(150,22),(236,40),(1450,30),(1530,42),(1392,18),(330,16)):
    t=R.uniform(-3,3);b+=f'<g transform="rotate({t:.1f} {x} 900)"><rect x="{x}" y="-60" width="{w}" height="1000" fill="url(#b)"/>'
    for yy in range(R.randint(10,80),900,R.randint(118,160)):
        b+=f'<rect x="{x-3}" y="{yy}" width="{w+6}" height="7" rx="3" fill="#0a1512"/>'
        if R.random()<.6:
            s=R.choice((-1,1))
            for k in range(4):
                a=R.uniform(12,60)*s;L=R.randint(80,150);b+=f'<path d="M{x+w/2} {yy} q{L*.5} {-14} {L} 0 q{-L*.5} {16} {-L} 0Z" fill="#1d4a37" opacity=".9" transform="rotate({a if s>0 else 180+a:.0f} {x+w/2} {yy})"/>'
    b+='</g>'
svg('ninja',d,b)
# --- Lâmina e Tinta (claro)
R=random.Random(21)
d='<filter id="t" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".012 .03" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="26"/></filter>'+lg('m1',(0,'#20232a',.62),(1,'#20232a',0))+lg('m2',(0,'#20232a',.38),(1,'#20232a',0))+lg('m3',(0,'#20232a',.2),(1,'#20232a',0))+lg('k',(0,'#f9f9f7'),(.5,'#9aa0a8'),(.52,'#dfe2e6'),(1,'#f4f5f6'))
b=f'<rect width="{W}" height="{H}" fill="#f1ece1"/><g filter="url(#t)"><circle cx="1150" cy="310" r="190" fill="#c8321f"/>'
def mont(y,a,n,g):
    p=f'M-40 {H}';
    for i in range(n+1): p+=f' L{-40+i*(W+80)/n:.0f} {y-(a if i%2 else a*.25)*R.uniform(.55,1):.0f}'
    return f'<path d="{p} L{W+40} {H}Z" fill="url(#{g})"/>'
b+=mont(560,250,9,'m3')+mont(650,240,8,'m2')+mont(780,230,7,'m1')+'</g>'
b+='<g transform="translate(690 800) rotate(-31)"><path d="M250 -9 L980 -13 Q1040 -12 1072 -34 Q1050 12 985 13 L250 9Z" fill="url(#k)" stroke="#2a2d33" stroke-width="1.5"/><path d="M250 2 Q600 -4 985 4" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/><ellipse cx="246" cy="0" rx="9" ry="34" fill="#1b1d22"/><ellipse cx="246" cy="0" rx="4" ry="24" fill="#b08a3c"/><rect x="40" y="-13" width="200" height="26" rx="6" fill="#1b1d22"/>'+''.join(f'<path d="M{x} -13 l13 13 l-13 13 l-13 -13Z" fill="#c8321f"/>' for x in range(64,236,30))+'</g>'
for _ in range(46):
    x,y=R.gauss(1080,250),R.gauss(640,110);b+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{abs(R.gauss(0,5))+1:.1f}" fill="#1b1d22" opacity="{R.uniform(.35,.85):.2f}"/>'
svg('tinta',d,b)
# --- Cidade Néon
R=random.Random(33)
d=lg('c',(0,'#0a0717'),(.6,'#23104a'),(1,'#5a1c66'))+lg('p',(0,'#0d0a1c'),(1,'#1a1238'))+lg('q',(0,'#2a1758'),(1,'#3a1c66'))+lg('r',(0,'#120a28'),(1,'#07050f'))
b=f'<rect width="{W}" height="{H}" fill="url(#c)"/>'
def pred(f,y0,y1,w0,w1,op,lz):
    s='';x=-20
    while x<W:
        w=R.randint(w0,w1);y=R.randint(y0,y1);s+=f'<rect x="{x}" y="{y}" width="{w}" height="{760-y}" fill="{f}" opacity="{op}"/>'
        if R.random()<.5: s+=f'<rect x="{x+w*.45:.0f}" y="{y-R.randint(20,70)}" width="4" height="80" fill="{f}" opacity="{op}"/>'
        if lz:
            for yy in range(y+18,740,22):
                for xx in range(x+12,x+w-14,18):
                    if R.random()<.3: s+=f'<rect x="{xx}" y="{yy}" width="8" height="10" fill="{R.choice(("#ffd58a","#7be9ff","#ff8bd0","#ffd58a"))}" opacity="{R.uniform(.35,.95):.2f}"/>'
        x+=w+R.randint(2,10)
    return s
b+=pred('url(#q)',180,420,70,130,.75,False)+pred('url(#p)',260,560,100,180,1,True)
for x,y,h,c in((980,300,260,'#ff3fa4'),(1240,240,300,'#28e0ff'),(1470,360,220,'#ff3fa4'),(760,430,190,'#28e0ff'),(1110,470,150,'#ffcf4a')):
    b+=f'<rect x="{x-12}" y="{y-12}" width="66" height="{h+24}" rx="12" fill="{c}" opacity=".14"/><rect x="{x}" y="{y}" width="42" height="{h}" rx="6" fill="#0d0a1c" stroke="{c}" stroke-width="4"/>'
    for k in range(y+20,y+h-24,40): b+=f'<path d="M{x+11} {k} h20 M{x+21} {k} v18 M{x+12} {k+18} h{R.randint(10,20)}" stroke="{c}" stroke-width="4" stroke-linecap="round"/>'
b+='<rect y="752" width="1600" height="148" fill="url(#r)"/>'
for x,c in((1001,'#ff3fa4'),(1261,'#28e0ff'),(1491,'#ff3fa4'),(781,'#28e0ff'),(1131,'#ffcf4a')):
    for k in range(7): b+=f'<rect x="{x-20-R.randint(0,16)}" y="{764+k*18}" width="{R.randint(30,70)}" height="4" rx="2" fill="{c}" opacity="{.5-k*.06:.2f}"/>'
svg('neon',d,b)
# --- Torneio (linhas de velocidade)
R=random.Random(12);cx,cy=1130,430
d=rg('c',(0,'#ffe9a3'),(.18,'#ffb52e'),(.5,'#f0561d'),(1,'#7d1420'),cx=.706,cy=.478,r=.72)+'<pattern id="pt" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="11" cy="11" r="4.4" fill="#5c0d18"/></pattern>'+lg('mk',(0,'#fff',0),(1,'#fff',1))+'<mask id="ms"><rect width="1600" height="900" fill="url(#mk)"/></mask>'
b=f'<rect width="{W}" height="{H}" fill="url(#c)"/><rect width="{W}" height="{H}" fill="url(#pt)" opacity=".5" mask="url(#ms)"/>'
a=0
while a<360:
    w=R.uniform(.5,2.6);r0=R.uniform(210,430);p=[(cx+r0*math.cos(math.radians(a+w/2)),cy+r0*math.sin(math.radians(a+w/2)))]+[(cx+1700*math.cos(math.radians(q)),cy+1700*math.sin(math.radians(q))) for q in(a,a+w)]
    b+='<path d="M'+' L'.join(f'{x:.0f} {y:.0f}' for x,y in p)+f'Z" fill="{R.choice(("#fff4cf","#4a0a14","#4a0a14","#ffd15c"))}" opacity="{R.uniform(.55,.95):.2f}"/>';a+=w+R.uniform(.8,4.2)
def estrela(r1,r2,n,c,s):
    q=random.Random(s);p=[]
    for i in range(n*2):
        r=(r1 if i%2==0 else r2)*q.uniform(.82,1.15);t=math.pi*i/n;p.append(f'{cx+r*math.cos(t):.0f} {cy+r*math.sin(t):.0f}')
    return f'<path d="M{" L".join(p)}Z" fill="{c}"/>'
b+=estrela(300,176,15,'#4a0a14',2)+estrela(268,160,15,'#ffc53a',2)+estrela(214,120,15,'#fff8e2',2)
b+=f'<path d="M{cx+18} {cy-120} L{cx-66} {cy+14} L{cx-8} {cy+14} L{cx-32} {cy+124} L{cx+70} {cy-26} L{cx+10} {cy-26}Z" fill="#e2421b" stroke="#4a0a14" stroke-width="8" stroke-linejoin="round"/>'
svg('torneio',d,b)
# ícone
open('/home/claude/rota/build/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#2f4be0"/><path d="M140 392 V250 a56 56 0 0 1 56-56 h120 a56 56 0 0 0 56-56 v-18" fill="none" stroke="#fff" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/><circle cx="140" cy="392" r="50" fill="#fff"/><circle cx="372" cy="124" r="50" fill="#fff"/><circle cx="372" cy="392" r="26" fill="#fff" opacity=".45"/></svg>')
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']);g=b.new_page(viewport={'width':1280,'height':720})
    g.set_content('');
    for n in('mar','ninja','tinta','neon','torneio'): g.goto(f'file://{O}{n}.svg');g.screenshot(path=f'/tmp/c_{n}.png')
    g=b.new_page(viewport={'width':512,'height':512});s=open('/home/claude/rota/build/icon.svg').read();g.set_content('<style>body{margin:0}</style>'+s);g.screenshot(path='/home/claude/rota/build/icon.png',omit_background=True)
