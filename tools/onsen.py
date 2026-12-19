"""Draw three original, square textile designs for Mochi Wash. Requires Pillow."""
from math import sin,cos,pi
from pathlib import Path
from random import Random
from PIL import Image,ImageDraw

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets'
OUT.mkdir(exist_ok=True)
S=3
INK='#572f42'; PAPER='#fff5dc'; WHITE='#fffcf3'; HONEY='#ffbb35'; PINK='#ff80a2'; RED='#dc385a'; TEAL='#158c92'

def start(c):
    global im,d
    im=Image.new('RGB',(1000*S,1000*S),c);d=ImageDraw.Draw(im)

def xy(points):return [(round(x*S),round(y*S)) for x,y in points]
def oval(x,y,a,b,color,edge=INK,w=7):
    d.ellipse(((x-a)*S,(y-b)*S,(x+a)*S,(y+b)*S),color,edge,round(w*S))
def dot(x,y,r,c,edge=None,w=5):oval(x,y,r,r,c,edge,w)
def box(x,y,X,Y,r,c,edge=INK,w=6):
    d.rounded_rectangle((x*S,y*S,X*S,Y*S),r*S,c,edge,round(w*S))
def line(p,c=INK,w=6):
    d.line(xy(p),fill=c,width=round(S*w),joint='curve')
    for x,y in [p[0],p[-1]]:dot(x,y,w*.49,c)
def shape(p,c,edge=INK,w=6):
    d.polygon(xy(p),fill=c)
    if edge:line(p+[p[0]],edge,w)
def path(*pts):
    p=[]
    for k in range(0,len(pts)-1,3):
        for j in range(25):
            f=j/25;u=1-f
            p.append(tuple(u**3*pts[k][z]+3*u*u*f*pts[k+1][z]+3*u*f*f*pts[k+2][z]+f**3*pts[k+3][z] for z in [0,1]))
    return p+[pts[-1]]
def arc(x,y,a,b,l,h,c,w):
    line([(x+a*cos(t*pi/180),y+b*sin(t*pi/180)) for t in [l+j*(h-l)/48 for j in range(49)]],c,w)
def local(p,x,y,s=1,a=0):
    return [(x+s*(i*cos(a)-j*sin(a)),y+s*(i*sin(a)+j*cos(a))) for i,j in p]
def star(x,y,r,c=WHITE):
    shape([(x+r*.72*cos(t*pi/30)**3,y+r*sin(t*pi/30)**3) for t in range(60)],c,None)
def petal(x,y,r,a,color,edge):
    p=path((0,0),(-.64,-.48),(-.41,-1.32),(0,-.89),(.41,-1.32),(.64,-.48),(0,0))
    shape(local(p,x,y,r,a),color,edge,r*.045)
def flower(x,y,r,c='#ffc2cd',edge='#ce5475',angle=0):
    for j in range(5):petal(x,y,r,j*2*pi/5+angle,c,edge)
    for j in range(5):
        a=j*2*pi/5+angle;p=(x+r*.4*sin(a),y-r*.4*cos(a));line([(x,y),p],RED,r*.035);dot(*p,r*.055,RED)
    dot(x,y,r*.14,HONEY)
def leaf(x,y,r,a,c='#368e5c'):
    shape(local(path((0,0),(-.39,-.42),(-.29,-.84),(0,-1),(.45,-.51),(.29,-.15),(0,0)),x,y,r,a),c,INK,3)
    line(local([(0,0),(0,-.72)],x,y,r,a),PAPER,1.6)
def fruit(x,y,r):
    oval(x,y,r,r*.89,'#ff9931',INK,r*.103);oval(x-1,y-r*.13,r*.91,r*.68,'#ffda46',None)
    oval(x-r*.31,y-r*.46,r*.25,r*.112,WHITE,None)
    for j in range(4):dot(x+r*(.15+.37*sin(j*2)),y+r*(.27+.15*cos(j*4)),r*.053,'#ec7b1c')
    leaf(x,y-r*.69,r*.87,1.2)
def cloud(x,y,s,c):
    box(x-s,y-s*.12,x+s,y+s*.15,s*.13,c,None)
    box(x-s*.59,y-s*.365,x+s*.68,y,s*.17,c,None)
    box(x-.48*s,y+.22*s,x+.27*s,y+.31*s,s*.05,c,None)
def waves(y,step,edge,accent):
    for j in range(11):
        for k in range(-1,12):
            x=step*(k+j%2*.5);v=y+step*.41*j
            for radius in [.60,.44,.30,.16]:
                dot(x,v,step*radius,accent,edge,3.7)
def frame(base,band,trim):
    for r,w,c in [(0,12,INK),(12,8,PAPER),(20,40,base),(60,7,INK),(67,9,band),(76,4,trim)]:
        d.rectangle((S*r,S*r,S*(1000-r)-1,S*(1000-r)-1),outline=c,width=w*S)
    for side in range(4):
        def p(x,y):return local([(x-500,y-500)],500,500,1,side*pi/2)[0]
        for j in range(22):
            x=38+j*42
            if j%2==0:flower(*p(x,40),18,PAPER,trim,j*.32)
            else:star(*p(x,40),13,band)
            for u in [29,51]:dot(*p(x+20,u),2.85,trim)
        for k in range(65):line([p(21+k*15,69),p(28+k*15,73)],PAPER,1.85)
    for x in [57,943]:
        for y in [57,943]:
            dot(x,y,44,band,INK,4);dot(x,y,36,base,trim,3);flower(x,y,32,PAPER,PINK,.26)

def sparkles(seed):
    rng=Random(seed)
    for j in range(115):
        x=rng.randrange(85,915);y=rng.randrange(80,802)
        if j%3==0:star(x,y,rng.randrange(7,23),WHITE)
        else:dot(x,y,rng.randrange(2,6),PAPER)

def trees():
    for side in [0,1]:
        def X(x):return 1000-x if side else x
        line([(X(64),388),(X(122),246),(X(261),148),(X(296),54)],INK,19)
        line([(X(94),277),(X(238),241),(X(374),120)],INK,11)
        line([(X(62),134),(X(241),101),(X(318),64)],INK,12)
        for i,(x,y,r) in enumerate([(87,242,107),(210,114,104),(335,64,63),(218,216,51),(299,156,59),(154,310,53),(76,96,132)]):
            dot(X(x),y,r,'#f584a0')
            rng=Random(i+side*15)
            for j in range(15):
                a=j*.7162;s=r*rng.uniform(.2,.99);dot(X(x+cos(a)*s),y+sin(a)*s,r*.42,['#ff9aad','#ffc0c9','#ff8fa4','#ffb2be'][j%4])
        for i,(x,y,r) in enumerate([(89,285,56),(203,126,55),(309,95,48),(203,241,47),(290,200,31),(140,178,38),(147,332,27),(105,94,36),(237,70,27),(118,375,20)]):
            flower(X(x),y,r,WHITE if i%2==0 else '#ffced7','#e85a7b',i+.4)

def big_eyes(x,y,spread):
    for side in [-1,1]:
        u=x+side*spread
        oval(u,y,23,30,'#391f36',None);oval(u+2,y+10,17,15,'#793e42',None)
        oval(u-6,y-11,9,10,WHITE,None);dot(u+7,y+7,4.5,WHITE)
        oval(x+side*(spread+49),y+39,35,20,'#ff9b9d',None)
        for k in [-1,0,1]:
            v=x+side*(spread+49)+k*12;line([(v+2,y+35),(v-2,y+42)],'#e96774',3)
def cat_mouth(x,y):
    shape(local(path((-12,-3),(-14,-13),(14,-13),(12,-3),(8,6),(0,8),(0,8)),x,y),'#c75556',INK,4)
    line(local(path((-33,12),(-27,30),(-5,27),(0,9),(5,27),(27,30),(33,12)),x,y),INK,7)
def paw(x,y,c):
    oval(x,y,51,42,c,INK,7)
    for k in [-1,1]:line([(x+k*15,y+18),(x+k*16,y+33)],INK,5)
    arc(x,y,33,27,216,273,WHITE,5)
def duck(x,y,k):
    def O(u,v,r,h,c,e=INK):oval(x+k*u,y+k*v,r*k,h*k,c,e,5*k)
    O(12,9,61,35,'#ffc338');O(7,3,55,28,'#ffdf53',None);O(-13,-27,41,39,'#ffdb49');O(-29,-33,5,7,INK,None)
    O(-54,-23,16,7,'#fd7438');O(-18,-17,10,6,'#ff9267',None);O(27,9,22,10,'#ffb32b',None);O(-9,-52,12,5,PAPER,None)
def bun_cat():
    start('#65cfcc');dot(499,248,145,'#fff0b6');cloud(445,159,104,WHITE);cloud(802,329,134,PAPER)
    for j in range(4):
        box(58,399+91*j,946,484+91*j,9,'#f1b071',INK,4);line([(66,416+91*j),(933,416+91*j)],PAPER,6)
        for x in [172,304,686,853]:dot(x,441+j*91,6,'#a8714b')
    trees();sparkles(41)
    waves(702,135,'#67e6cb','#139ba7')
    for x,y,q in [(177,510,-1),(813,472,1),(242,370,-1)]:
        for v in [0,34]:
            line(local(path((v,0),(v-41,-36),(v+44,-54),(v,-118)),x,y,q*.77 if q>0 else .84,.01),WHITE,11)
    oval(500,661,212,221,'#f5c7b2',INK,10);oval(504,631,175,194,'#fff9e7',None)
    # Wide rounded cheeks with asymmetrical calico patches.
    shape(path((261,438),(232,332),(243,184),(291,165),(317,151),(385,207),(416,229),(483,218),(525,209),(597,228),(645,174),(690,147),(727,166),(768,189),(771,328),(756,415),(806,568),(666,620),(498,619),(298,615),(198,539),(261,438)),PAPER,INK,11)
    shape(path((260,337),(254,249),(273,168),(299,172),(341,174),(389,219),(405,233),(381,319),(328,368),(260,337)),'#fcaf52',None)
    shape(path((607,234),(649,161),(701,157),(722,173),(755,193),(763,288),(754,325),(714,329),(635,331),(607,234)),'#865655',None)
    for x,q in [(300,1),(704,-1)]:
        shape([(x,209),(x+q*66,261),(x-q*24,304)],'#fd9593',INK,6)
    for x in [463,496,529]:line([(x,257),(x-6,292)],'#f29b54',13)
    for side in [-1,1]:
        for i in range(3):line([(500+side*204,416+i*25),(500+side*(274-i*2),403+40*i)],INK,7)
    big_eyes(500,380,91);cat_mouth(500,408)
    box(392,185,609,256,30,'#fbddd5',INK,8);box(404,171,592,225,19,WHITE,INK,7);line([(429,194),(572,194)],'#81ded0',7)
    flower(583,221,46,'#ff8da6',INK,.5)
    oval(500,755,467,189,'#9c502f',INK,12)
    for j in range(17):
        x=65+j*54;box(x,698,x+54,926,4,['#f5ab61','#ffc573','#fdb563'][j%3],INK,4)
        line([(x+12,752),(x+12,889)],'#d98841',4)
    oval(500,698,475,139,'#ffce7f',INK,12);oval(500,695,435,109,'#75e5d9',INK,7)
    for x,y,r in [(195,674,68),(557,670,100),(678,743,77),(284,743,73)]:
        oval(x,y,r,17,None,'#fffbea',7)
    for j in range(26):
        x=(j*73)%770+115;y=614+(j*37)%136
        if ((x-500)/419)**2+((y-694)/93)**2<1:dot(x,y,5+j%4,PAPER)
    for x,y,r in [(264,648,49),(610,703,38),(147,600,47),(825,643,28)]:fruit(x,y,r)
    for x,y in [(410,748),(360,613),(850,704)]:flower(x,y,32,PINK,INK,x)
    duck(765,663,1.43);paw(338,588,WHITE);paw(653,589,WHITE)
    oval(500,857,81,61,'#d44255',INK,7);oval(500,857,68,48,None,PAPER,3)
    arc(500,873,37,16,161,375,PAPER,5);arc(500,865,46,26,19,160,PAPER,4)
    for x in [480,500,520]:line(path((x,865),(x+12,856),(x-11,843),(x,830)),PAPER,6)
    frame('#ee5277','#faba57','#ffb0c0');save('yuzu')

def shiba():
    start('#82d9ef');dot(691,263,149,'#ff6964',PAPER,9);cloud(195,243,114,WHITE);cloud(755,362,197,PAPER);cloud(478,133,112,WHITE)
    shape([(43,561),(305,190),(421,190),(891,549)],'#5d849e',INK,8)
    shape([(187,364),(305,190),(421,190),(620,342),(430,277),(433,352),(363,261),(322,335),(306,278)],WHITE,INK,6)
    sparkles(919);waves(572,148,'#5cc9dd','#1c5589')
    for x,y,s in [(159,587,1),(788,636,.74)]:
        p=path((-170,222),(-89,-62),(82,-260),(220,-93),(289,-11),(196,42),(182,22),(245,-113),(123,-30),(197,77),(241,121),(187,209),(147,202),(46,178),(118,81),(77,96),(9,180),(-17,213),(-170,222))
        shape(local(p,x,y,s),'#5edbd7',INK,7)
        for j in range(13):dot(x+(17*j-33)*s,y-(89+53*sin(j*.2))*s,18+(j*23)%28,PAPER,TEAL,4)
    oval(500,742,246,200,'#fa8c3c',INK,10);oval(500,751,166,145,PAPER,None)
    shape(path((275,439),(258,331),(238,215),(284,207),(342,198),(389,253),(416,273),(470,256),(519,253),(577,270),(615,232),(697,181),(729,207),(761,240),(735,366),(731,402),(871,788),(179,770),(275,439)),'#f69945',INK,12)
    for s in [-1,1]:
        shape([(500+202*s,255),(500+218*s,356),(500+127*s,304)],'#ffa592',INK,7)
        oval(500+85*s,376,33,21,PAPER,None)
    shape(path((266,467),(337,506),(391,551),(437,503),(478,456),(518,466),(551,500),(595,556),(693,495),(738,455),(782,740),(233,750),(266,467)),PAPER,None)
    big_eyes(500,436,92);oval(500,489,29,18,INK,None);dot(490,484,6,WHITE)
    shape(path((473,527),(474,600),(525,600),(528,527)),'#eb6a78',INK,8);line([(500,501),(500,519)],INK,7)
    line(path((450,512),(462,541),(488,539),(500,519),(521,547),(550,530),(553,509)),INK,7)
    shape([(295,596),(507,630),(688,590),(679,670),(513,793),(311,688)],RED,INK,10)
    line([(311,668),(510,766),(664,652)],PAPER,8)
    for x,y in [(378,652),(502,691),(613,641)]:flower(x,y,28,WHITE,'#ef906d')
    for j in range(8):
        x=j*122+33;v=849+42*cos(j*2);dot(x,v,124,'#5bd0d6',PAPER,12);dot(x,v+49,109,'#107fb0',PAPER,4)
        for z in [90,72,54,36]:dot(x,v+49,z,None,'#77e1dc',5)
    paw(354,750,PAPER);paw(676,744,PAPER)
    for x,y in [(158,350),(813,393),(714,751),(272,633),(801,457),(230,537)]:flower(x,y,35,'#ffa0ba',PAPER,x)
    frame('#195778','#ff7c69','#8de1de');save('fuji')

def rabbit():
    start('#6653a6');dot(500,432,344,'#f8be7d',INK,6);dot(500,412,329,'#ffe699')
    for x,y,r in [(340,248,63),(705,325,69),(283,528,92),(556,624,65)]:dot(x,y,r,'#ffda8a')
    for x,y,r in [(187,389,175),(804,275,132),(810,546,150),(148,661,180),(615,666,126)]:cloud(x,y,r,'#ffb3cb')
    sparkles(167)
    for x,y in [(175,499),(781,378),(192,182),(810,154),(586,528)]:flower(x,y,39,'#ff8aa5',WHITE,y)
    for x,a in [(418,-.31),(571,.26)]:
        p=path((-56,0),(-103,-339),(103,-353),(56,0));shape(local(p,x,376,1,a),PAPER,INK,11);shape(local(p,x,365,.64,a),'#ff9fbb',None)
    oval(500,719,202,167,WHITE,INK,11);oval(500,480,237,188,PAPER,INK,11);oval(500,461,222,162,WHITE,None)
    big_eyes(500,462,96);cat_mouth(500,471);flower(638,329,58,PINK,INK,.68);flower(694,369,41,PAPER,INK,.37)
    oval(500,843,426,101,'#8f4449',INK,9);oval(500,821,425,78,RED,INK,9);oval(500,811,383,56,'#ffe3c4',INK,5)
    for j,(x,y) in enumerate([(140,695),(275,683),(785,695)]):
        for i,c in enumerate(['#7fc781','#ffecde','#ff98af']):
            u=x+(-1 if x<500 else 1)*i*14;v=y-71*i+34;dot(u,v,52,c,INK,7);oval(u-14,v-24,14,7,WHITE,None)
    line([(202,748),(813,749)],'#7a433a',23);line([(202,745),(813,747)],'#ffbb7e',9)
    for i,c in enumerate(['#8dcc74',PAPER,'#ff88aa']):
        x=356+144*i;dot(x,731,87,c,INK,9);oval(x-22,691,23,13,WHITE,None)
        dot(x-24,739,7,INK);dot(x+24,739,7,INK);arc(x,744,10,8,8,172,INK,4)
    paw(376,637,WHITE);paw(624,638,WHITE)
    for x in [215,720,302,804]:flower(x,835+(x%3)*16,44,PINK,PAPER,x)
    frame('#7d4a96','#ff80a8','#ffc970');save('dango')
def save(name):
    im.resize((1610,1610),Image.Resampling.LANCZOS).save(OUT/(name+'.webp'),quality=93,method=5)
if __name__=='__main__':
    bun_cat();shiba();rabbit()
    print('Painted yuzu, fuji and dango rugs')
