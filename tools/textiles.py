"""Paint the textile plates and the relief maps used by the washroom. Requires Pillow & numpy."""
from pathlib import Path
from math import sin,cos,pi,radians,hypot
from PIL import Image,ImageDraw,ImageFilter,ImageOps,ImageEnhance
import numpy as np
import random

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets'
OUT.mkdir(exist_ok=True)
S=1.55
N=round(1400*S)
gold='#f8b746';cream='#ffe5a0';teal='#079d97';sea='#05465c';ink='#071e36';pink='#fd7246';leaf='#59d9aa';blue='#0c4585'
def init(c):
    global plate,draw
    plate=Image.new('RGB',(N,N),c);draw=ImageDraw.Draw(plate)
def points(p):return [(round(x*S),round(y*S)) for x,y in p]
def stroke(p,c,w=1):draw.line(points(p),fill=c,width=max(1,round(w*S)),joint='curve')
def poly(p,c,edge=None,w=1):
    draw.polygon(points(p),fill=c)
    if edge:stroke([*p,p[0]],edge,w)
def dot(x,y,r,c,edge=None,w=1,ry=None):
    h=r if ry is None else ry
    draw.ellipse(((x-r)*S,(y-h)*S,(x+r)*S,(y+h)*S),fill=c,outline=edge,width=round(w*S))
def ray(x,y,r,a):return (x+sin(a)*r,y-cos(a)*r)
def curve(*p):
    path=[]
    for i in range(0,len(p)-3,3):
        for t in np.linspace(0,1,18,endpoint=False):
            b=1-t
            path.append(tuple(b**3*p[i][k]+3*t*b*b*p[i+1][k]+3*t*t*b*p[i+2][k]+t**3*p[i+3][k] for k in [0,1]))
    return path+[p[-1]]
def local(x,y,a,p):
    u,v=cos(a),sin(a)
    return [(x+i*u-j*v,y+i*v+j*u) for i,j in p]
def petal(x,y,a,length,width,c,edge=None,w=1):
    p=[(sin(t*2*pi)*width*(.69+.27*cos(t*2*pi)),-length*(.5-.5*cos(t*2*pi))) for t in np.arange(0,1.01,.05)]
    poly(local(x,y,a,p),c,edge,w)
def blossom(x,y,r,c=pink,petals=8,rot=0):
    for j in range(petals):
        a=2*pi*j/petals+rot;petal(x,y,a,r,r*2.9/petals,c,cream,max(.8,r*.037))
    dot(x,y,r*.38,ink,gold,1.8);dot(x,y,r*.21,gold);dot(x,y,r*.08,cream)
def mandala(x,y,r,num,colors):
    dot(x,y,r,colors[-1],gold,4)
    for ring,s in enumerate([.97,.86,.74,.60,.43,.265]):
        n=round(num*[1,1,1,.5,.5,.25][ring]);c=colors[ring%len(colors)]
        for k in range(n):
            a=(k+ring*.5)*2*pi/n
            pos=ray(x,y,s*r*.48,a)
            petal(*pos,a,r*s*.54,3.35*s*r/n,c,cream,2.3)
            dot(*ray(x,y,s*r*.91,a),r*s*.024,colors[(ring+2)%len(colors)],gold,1.3)
            stroke([ray(x,y,s*r*.65,a),ray(x,y,s*r*.84,a)],gold,2.35)
        dot(x,y,r*s*.82,colors[(ring+1)%len(colors)],gold,2.5)
    blossom(x,y,r*.19,cream)
def eye(x,y,a,size):
    for scale,offset,c in [(1,0,ink),(.946,0,gold),(.86,-.02,'#b65b2f'),(.75,-.072,cream),(.655,-.077,'#0fb2ae'),(.55,-.119,'#13e0c2'),(.45,-.16,'#0b5bab'),(.33,-.19,'#091d56')]:
        pts=[]
        for t in np.linspace(0,pi*2,38):
            pts.append((size*scale*sin(t)*(.76+.25*cos(t)),size*(offset+scale*1.11*cos(t))))
        poly(local(x,y,a,pts),c)
    dot(*local(x,y,a,[(-.11*size,-.33*size)])[0],size*.077,'#d5faf3')
def feather(x,y,a,L,w,ix):
    outline=[(0,0),(-.43*w,-.32*L),(-w,-.74*L),(-w*.68,-.89*L),(0,-L),(w*.68,-.89*L),(w,-.74*L),(.43*w,-.32*L)]
    base=['#075060','#046c76','#007b7e','#094468'][ix%4]
    poly(local(x,y,a,outline),base,'#061f3b',3)
    for j in range(30):
        v=j/30;z=.06+.82*v;d=w*(.09+sin(pi*.722*v)*.91);c=[gold,teal,leaf,'#00abaf','#0b8291'][j%5]
        for k in [1,-1]:
            stroke(local(x,y,a,[(0,-L*z),(k*d*.54,-L*(z+.026)),(k*d,-L*(z+.091))]),c,2.1 if j%4 else 3)
    stroke(local(x,y,a,[(0,0),(0,-L*.78)]),gold,3.8)
    eye(*ray(x,y,L*.803,a),a,w*.83)
def peacock():
    init(ink)
    # The fan of eyes remains recognizable when the rug is viewed at an angle.
    for rank,(count,rad,mid,width) in enumerate([(35,790,920,53),(29,638,896,58),(23,506,886,52),(17,365,876,48)]):
        for k in range(count):
            a=(k-(count-1)/2)*3.93/(count-1);L=min(rad,660/(abs(sin(a))+.00001))
            feather(700,mid,a,L,width,k+rank)
    for side in [-1,1]:
        for j in range(5):
            feather(700,878,side*(1.71+.241*j),545-j*31,64,j)
        for x,y,s in [(516,995,95),(370,1052,70),(277,1016,38),(205,873,39),(185,390,61),(279,285,41),(416,200,43),(557,1152,48),(397,1194,35)]:
            blossom(700+x*side,y,s,pink if s>45 else '#ef9730')
    # Silk body, long hooked neck and crown.
    p=curve((623,520),(572,564),(590,655),(682,755),(546,761),(489,899),(608,1052),(652,1110),(696,1128),(720,1213),(789,1116),(915,1033),(898,875),(871,731),(698,687),(706,586),(749,588),(797,548),(764,500),(731,456),(653,471),(623,520))
    poly(p,ink,gold,15);stroke(p,cream,4)
    for i in range(39):
        u=i/39
        q=curve((614+103*u,539),(566+80*u,691),(752+88*u,727),(736+130*u,904),(738+104*u,1006),(700+125*u,1044),(719,1165))
        stroke(q,['#0958af','#168bc8','#12b9c2','#1366ae','#07357c'][i%5],4.3)
    for j in range(12,-1,-1):
        y=796+25*j
        for k in range(-5,6):
            x=711+k*28+14*(j%2)
            if (k/5.7)**2+((j-4)/8.7)**2<1:
                dot(x,y,18,['#144c91','#028897','#0b2e65'][j%3],gold,2,30)
                dot(x,y-1,9,'#1a96a7',None,1,19)
    wing=curve((673,771),(533,741),(496,924),(610,1061),(557,935),(743,951),(673,771))
    poly(wing,teal,gold,7)
    for i in range(14):
        u=i/14;stroke(curve((654-58*u,790),(705-211*u,890),(555,912),(601,1002)),[cream,'#093762',gold][i%3],4)
    for j in range(7):
        a=(j-3)*.255-.22
        stroke([(673,490),ray(673,490,131,a)],cream,4)
        eye(*ray(673,490,128,a),a,19)
    dot(685,539,87,'#073277',cream,6,65)
    poly(curve((615,540),(677,491),(696,485),(752,524),(718,524),(704,602),(615,540)),cream)
    dot(709,530,22,ink,'#d68631',4);dot(710,530,12,'#040d1b');dot(715,524,5,'white')
    poly(curve((747,534),(797,521),(841,532),(854,567),(817,555),(786,570),(747,548)),gold,ink,5)
    stroke([(748,548),(798,544),(850,564)],'#733e26',3)
    for k in range(6):stroke([(611+k*4,557),(638+k*6,587),(635+k*6,648)],'#05b3bb',2)
    for i in range(2):
        for k in range(5):blossom(179+1040*i,208+k*228,36,'#e67942')
    finish('plume',sea,teal)
def royal():
    init('#81172a');palette=['#8d1e37','#0d5065','#ec802d','#0b243b','#f2c479']
    for j in range(12):
        for i in range(12):
            x=i*111+(j%2)*55+78;y=j*111+75
            poly([(x-54,y),(x,y-56),(x+54,y),(x,y+56)],'#741631','#ca5940',2)
            for a in range(4):petal(x,y,a*pi/2,48,14,'#df8447' if i%2 else '#268487',cream,2)
            dot(x,y,10,gold)
    for x in [75,1325]:
        for y in [75,1325]:mandala(x,y,311,32,palette)
    for q in [0,1,2,3]:mandala(*ray(700,700,500,q*pi/2),119,24,palette[::-1])
    mandala(700,700,476,48,palette);mandala(700,700,214,32,palette[1:]+palette[:1]);finish('royal','#60152c','#bd4d2b')
def pond():
    init('#042945')
    for j in range(-1,19):
        for i in range(-1,9):
            for r in range(96,11,-15):dot(i*192+(j%2)*96,j*77,r,ink,'#0e6877',4)
    for x,y,r in [(700,700,521),(465,600,254),(950,362,199),(786,1094,269)]:
        for j in range(4):dot(x,y,r+j*13,None,'#49a5a3',3)
    rng=random.Random(836)
    for side in [1,-1]:
        def P(p):return [(700+side*(x-700),700+side*(y-700)) for x,y in p]
        for x,y,a in [(359,404,-2.6),(562,483,1.0),(543,724,1.9)]:
            for j in range(9):petal(*P([(x,y)])[0],a+.057*j+(0 if side==1 else pi),175-j*7,23,'#fa7534',gold,2)
        body=curve((527,260),(656,309),(552,532),(450,712),(376,855),(491,998),(602,1072),(539,1088),(421,1071),(351,985),(340,1010),(319,1098),(359,1177),(250,1093),(287,898),(301,831),(247,601),(287,405),(421,290),(462,255),(501,249),(527,260))
        poly(P(body),'#ffac46',cream,7)
        for j in range(20,-1,-1):
            off=(j/21-.5);xx=384+244*off**2-121*off;w=3+int(2.6*sin(j*.2+.14))
            for k in range(-w,w+1):
                x=xx+21*(k+.5*(j%2));y=421+j*21
                color=rng.choice(['#ee4521','#ff7424','#db4321'] if sin(j*.71+k*.4)>-.31 else ['#f9ecce','#fff9df'])
                dot(*P([(x,y)])[0],14,color,'#e18934',2,20)
        x,y=P([(510,333)])[0];dot(x,y,65,pink,cream,4);dot(*P([(440,314)])[0],10,ink,cream,3);dot(*P([(569,373)])[0],11,ink,cream,3)
    for x,y,k in [(698,689,139),(757,234,77),(621,1148,89),(1071,280,118),(243,1072,86)]:
        for j in range(10):petal(x,y,j*pi/5,k,k*.35,'#ff6581',cream,3)
        blossom(x,y,k*.64,'#fcbb83')
    finish('pond','#04243a','#07807c')
def finish(name,base,accent):
    # Repeating motifs are woven into the selvedge.
    for ix,r in enumerate([0,9,15,23,35,43,107,116,126,132]):
        draw.rectangle((r*S,r*S,N-1-r*S,N-1-r*S),outline=[ink,gold,base,accent,gold,ink,gold,accent,cream,base][ix],width=round(S*[9,6,8,12,8,64,9,10,6,7][ix]))
    for side in range(4):
        a=side*pi/2
        def pos(x,y):return local(700,700,a,[(x-700,y-700)])[0]
        for j in range(19):
            x=74+j*69.55
            if j%2:blossom(*pos(x,74),29,pink,8,pi/8)
            else:
                poly([pos(x+dx,74+dy) for dx,dy in [(-36,0),(0,-32),(36,0),(0,32)]],accent,gold,3.6)
                blossom(*pos(x,74),22,cream,6)
            dot(*pos(x+34,56),4,gold);dot(*pos(x+34,92),4,gold)
        for j in range(94):
            x=21+14.6*j;stroke([pos(x,24),pos(x+6,33),pos(x+13,24)],cream,2.6)
    out=plate.resize((1610,1610),Image.Resampling.LANCZOS)
    out.save(OUT/(name+'.webp'),quality=94,method=4)

def texture():
    rng=np.random.default_rng(711)
    n=1536
    def layer(k,y=None):
        ar=rng.normal(0,1,(y or k,k)).astype('f')
        return np.array(Image.fromarray(ar).resize((n,n),Image.Resampling.BICUBIC))
    def field(k):return sum(layer(k*2**j)*(.76**j) for j in range(7))
    def byte(v):return np.clip(v,0,255).astype('uint8')
    clods=field(9);grain=layer(n);soil=field(3);splats=layer(28);fine=field(19)
    h=clods*.5+fine*.27+.22*grain+np.maximum(0,layer(82)+.25)**1.8*.62
    # Bevel the relief so wet mud has warm lit ridges and dark pockets.
    dy,dx=np.gradient(h);ndl=np.clip(.83+.65*dy+.56*dx,.14,1.42)
    graininess=1+.056*grain
    tint=np.clip(soil*.15+.45,0,1);L=np.clip(.72+clods*.09+fine*.079+splats*.082+layer(36,5)*.105,.29,1.48)*ndl*graininess
    red=L*(110+tint*41);green=L*(72+tint*29);blue=L*(44+tint*23)
    specks=np.clip((grain-1.99)*.56,0,1)*92
    dirt=Image.fromarray(np.stack([byte(x+specks) for x in [red,green,blue]],axis=2))
    paint=ImageDraw.Draw(dirt,'RGBA');m=random.Random(65)
    for i in range(9200):
        x=m.randrange(n);y=m.randrange(n);r=m.uniform(.3,2.2) if i>1100 else m.uniform(1.7,6.2)
        span=m.uniform(.31,1.13);col=m.choice([(79,49,25,216),(42,26,18,210),(133,91,51,186),(178,134,78,181)])
        paint.ellipse((x-r*.72,y-r*span*.72,x+r*1.3,y+r*span*1.36),fill=(18,9,3,142));paint.ellipse((x-r,y-r*span,x+r,y+r*span),fill=col)
        if i<=1100:paint.arc((x-r,y-r*span,x+r,y+r*span),170,286,fill=(248,198,136,146),width=1)
    for i in range(1420):
        x=m.randrange(n);y=m.randrange(n);l=m.uniform(3,37);a=m.random()*pi*2;b=m.random()-.5
        path=[(x+l*t*cos(a+b*t),y+l*t*sin(a+b*t)) for t in [.0,.25,.5,.75,1]]
        paint.line(path,m.choice([(231,193,122,131),(20,11,8,124),(131,109,71,125)]),width=m.choice([1,1,2]))
    dirt.save(OUT/'earth.webp',quality=94)
    # Draw individual bent threads into a light map. A raised thread lights its neighbour.
    y,x=np.indices((n,n),dtype='f');v=158+layer(53,122)*5+layer(9)*6+grain*15
    v+=10*np.sin((x+.52*np.sin(y*1.3))*1.86)+10*np.cos(y*1.53+.41*np.cos(x*2))
    lint=Image.fromarray(byte(v));ld=ImageDraw.Draw(lint)
    for i in range(335000):
        x=m.randrange(n);y=m.randrange(n);dx=m.uniform(-2.55,2.55);dy=m.uniform(.7,4.4)
        ld.line((x+1,y+1,x+dx+1,y+dy+1),m.randrange(84,150));ld.line((x,y,x+dx,y+dy),m.randrange(156,221))
    lint.save(OUT/'tufts.webp',quality=94)

if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as pool:
        jobs=[pool.submit(f) for f in [texture,peacock]]
        jobs[1].result();royal();pond();jobs[0].result()
    print([(f.name,f.stat().st_size) for f in OUT.glob('*.webp')])
