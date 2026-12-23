# Hand-drawn chalk sketches: every stroke is drawn twice with a wobble.
import math,random
class S:
    def __init__(s,seed): s.r=random.Random(seed);s.o=[]
    def raw(s,pts,c='w',w=2.2,close=False,amp=1.0,twice=True):
        for k in range(2 if twice else 1):
            ph=[s.r.uniform(0,6.28) for _ in range(4)];n=len(pts);q=[]
            for i,(x,y) in enumerate(pts):
                t=i/max(1,n-1)*n*.35
                q.append((x+amp*(.55*math.sin(t*1.1+ph[0])+.35*math.sin(t*2.7+ph[1]))+s.r.uniform(-.18,.18),y+amp*(.55*math.sin(t*1.3+ph[2])+.35*math.sin(t*2.3+ph[3]))+s.r.uniform(-.18,.18)))
            d='M%.1f %.1f'%q[0]
            for i in range(1,len(q)-1):
                mx,my=(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2;d+='Q%.1f %.1f %.1f %.1f'%(*q[i],mx,my)
            d+='L%.1f %.1f'%q[-1]
            s.o.append(f'<path d="{d}" stroke="{C[c]}" stroke-width="{w if k==0 else w*.55:.1f}" opacity="{1 if k==0 else .55}"/>')
    def line(s,x1,y1,x2,y2,c='w',w=2.2):
        L=math.hypot(x2-x1,y2-y1);n=max(4,int(L/6));e=s.r.uniform(0,1.6)/max(L,1);s.raw([(x1+(x2-x1)*(i/n*(1+2*e)-e),y1+(y2-y1)*(i/n*(1+2*e)-e)) for i in range(n+1)],c,w,amp=.7)
    def poly(s,P,c='w',w=2.2):
        for a,b in zip(P,P[1:]):s.line(*a,*b,c,w)
    def ell(s,x,y,a,b=None,c='w',w=2.2,a0=None,a1=None):
        b=b or a;a0=s.r.uniform(0,360) if a0 is None else a0;a1=a0+375 if a1 is None else a1;n=max(10,int((a+b)*abs(a1-a0)/360*.8))
        s.raw([(x+a*math.cos(math.radians(a0+(a1-a0)*i/n)),y+b*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)],c,w,amp=min(1.1,a*.09+.3))
    def hatch(s,x,y,w,h,c,step=5,wd=1.6,ang=1):
        k=0;z=[]
        t=-h
        while t<w:
            x1,x2=max(0,t),min(w,t+h);y1,y2=h-(x1-t),h-(x2-t)
            if x2-x1>1:z+=[(x+x1,y+y1),(x+x2,y+y2)] if k%2==0 else [(x+x2,y+y2),(x+x1,y+y1)]
            t+=step;k+=1
        P=[]
        for a,b in zip(z,z[1:]):
            for i in range(4):P.append((a[0]+(b[0]-a[0])*i/4,a[1]+(b[1]-a[1])*i/4))
        if P:s.raw(P,c,wd,amp=.6,twice=False)
    def text(s,x,y,t,size=20,c='w',rot=0,anchor='middle'):
        s.o.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{C[c]}" text-anchor="{anchor}" transform="rotate({rot} {x} {y})">{t}</text>')
    def dart(s,x,y,ang,c='r',k=1):
        # point at x,y; flies along ang
        a=math.radians(ang);ux,uy=math.cos(a),math.sin(a)
        p=lambda l,q:(x-ux*l*k-uy*q*k,y-uy*l*k+ux*q*k)
        s.poly([p(0,0),p(13,0)],'w',1.8);s.poly([p(13,-2.6),p(31,-2.6),p(31,2.6),p(13,2.6),p(13,-2.6)],'w',2)
        for l in(17,21,25,28):s.line(*p(l,-2.4),*p(l,2.4),'w',1.2)
        s.line(*p(31,0),*p(42,0),'w',1.8);s.poly([p(40,0),p(47,-8),p(59,-8),p(54,0),p(59,8),p(47,8),p(40,0)],c,2.2);s.line(*p(42,0),*p(54,0),c,1.5)
    def board(s,x,y,r,c1='r',c2='g'):
        s.ell(x,y,r);s.ell(x,y,r*.86,w=1.6);s.ell(x,y,r*.55,w=1.4);s.ell(x,y,r*.46,w=1.4);s.ell(x,y,r*.12,c=c1,w=2.4)
        for i in range(10):
            a=math.radians(18+i*36-9);s.line(x+r*.14*math.cos(a),y+r*.14*math.sin(a),x+r*.86*math.cos(a),y+r*.86*math.sin(a),w=1.1)
        for i in range(10):
            a0=18*2*i-9;s.ell(x,y,r*.93,c=(c1,c2)[i%2],w=r*.085,a0=a0,a1=a0+17);s.ell(x,y,r*.505,c=(c2,c1)[i%2],w=r*.05,a0=a0,a1=a0+17)
    def owl(s,x,y,k=1,c='w'):
        s.ell(x,y+20*k,17*k,20*k,c);s.ell(x,y,19*k,16*k,c)
        for q in(-1,1):s.ell(x+q*8*k,y,7.5*k,c='g',w=2);s.ell(x+q*8*k,y,3.6*k,c='r',w=2.2);s.poly([(x+q*17*k,y-8*k),(x+q*16*k,y-23*k),(x+q*7*k,y-15*k)],c,2)
        s.poly([(x-3*k,y+6*k),(x,y+12*k),(x+3*k,y+6*k)],'y',2)
C=dict(w='#eef1f5',r='#ff5a63',g='#2fd47a',y='#ffc53d',b='#5cb0ff',v='#b795ff',d='#6b7380')
D={}
def sk(n,seed,vb='0 0 160 110'):
    def f(fn):
        s=S(seed);fn(s);D[n]=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="Bradley Hand,Segoe Print,Chalkboard SE,Comic Sans MS,cursive" font-weight="700">'+''.join(s.o)+'</svg>';return fn
    return f
@sk('x01',1)
def _(s):s.board(106,56,46);s.dart(104,38,22,'r',.95);s.dart(109,45,12,'b',.95);s.text(26,96,'501',22,'w',-8);s.line(8,92,46,86,'r',2.6)
@sk('cricket',2)
def _(s):
    s.line(80,8,80,104,w=1.6);s.line(56,14,56,104,'d',1.4);s.line(104,14,104,104,'d',1.4)
    for i,t in enumerate(('20','19','18','17')):s.text(80,29+i*24,t,15,'y')
    m=lambda x,y,n,c:(s.line(x-7,y+7,x+7,y-7,c,2.6) if n>0 else 0,s.line(x-7,y-7,x+7,y+7,c,2.6) if n>1 else 0,s.ell(x,y,10.5,c=c,w=2.2) if n>2 else 0)
    for i,(a,b) in enumerate(((3,1),(2,3),(3,0),(1,2))):m(34,23+i*24,a,'g');m(126,23+i*24,b,'r')
@sk('training',3)
def _(s):
    for i in range(5):s.poly([(14+i*24,100-i*17),(38+i*24,100-i*17),(38+i*24,100-(i+1)*17)],'w',2.2)
    s.board(133,24,19);s.owl(56,52,.72);s.dart(112,28,-14,'b',.62);s.hatch(16,92,20,9,'d');s.hatch(64,74,20,26,'d')
@sk('party',4)
def _(s):
    s.board(70,70,35);s.poly([(50,37),(80,12),(92,43)],'y',2.6);s.line(50,37,92,43,'y',2.6);s.ell(80,11,4,c='r')
    for x,y,c in((61,33,'r'),(74,25,'b'),(82,35,'g')):s.ell(x,y,2.6,c=c)
    s.r.seed(9)
    for i in range(20):
        x,y=s.r.choice([s.r.uniform(6,28),s.r.uniform(114,154)]),s.r.uniform(6,100);a=s.r.uniform(0,6);s.line(x,y,x+6*math.cos(a),y+6*math.sin(a),s.r.choice('rgby'),2.8)
@sk('online',5)
def _(s):
    for x,q in((26,-8),(134,8)):
        s.poly([(x-15,26+q),(x+15,26-q),(x+15,86-q),(x-15,86+q),(x-15,26+q)]);s.board(x,54,11);s.line(x-4,80,x+4,80,w=2)
    s.raw([(46+i*2.8,52-22*math.sin(i/24*math.pi)) for i in range(25)],'d',1.6);s.dart(96,30,8,'v',.8)
    s.ell(26,12,4,c='g');s.ell(134,12,4,c='g')
@sk('atw',6)
def _(s):
    s.ell(80,56,34,c='b');s.ell(80,56,14,34,'b',1.5);s.line(46,56,114,56,'b',1.5);s.ell(80,56,31,12,'d',1.3)
    s.ell(80,58,58,17,'y',2,a0=150,a1=392);s.dart(136,66,-60,'r',.8)
    for t,x,y in(('1',62,46),('2',88,38),('3',99,68),('20',68,76)):s.text(x,y,t,13)
@sk('ckt',7)
def _(s):
    s.poly([(34,98),(34,14),(82,8),(82,104),(34,98)]);s.poly([(34,14),(24,14),(24,98),(34,98)],'d',1.6);s.ell(74,57,2.6,c='y');s.text(58,40,'OUT',15,'g',-7)
    s.board(126,54,26);s.dart(126,30,28,'g',.8)
@sk('c121',8)
def _(s):
    s.raw([(8,100),(30,74),(44,82),(74,28),(88,46),(100,38),(142,100)],'w',2.4);s.poly([(62,50),(70,56),(78,48),(86,57),(92,48)],'d',1.6)
    s.line(74,28,74,4,'w',2);s.poly([(74,4),(98,10),(74,17)],'r',2.4);s.text(120,34,'121',21,'y',6);s.dart(50,66,-52,'b',.7)
@sk('bobs',9)
def _(s):
    s.board(56,56,44,'d','g');s.dart(56,15,32,'g',.8);s.text(128,48,'27',34,'y',7);s.line(108,58,150,62,'y',2.4);s.text(116,84,'+2',15,'g');s.text(142,88,'−2',15,'r')
@sk('hiscore',10)
def _(s):
    s.poly([(50,20),(110,20)]);s.raw([(50,20),(52,42),(62,58),(76,64),(84,64),(98,58),(108,42),(110,20)],'y',2.6);s.ell(46,32,11,12,'y',2.2,a0=70,a1=290);s.ell(114,32,11,12,'y',2.2,a0=-110,a1=110)
    s.poly([(80,64),(80,82)],'y');s.poly([(62,98),(98,98),(92,83),(68,83),(62,98)],'w');s.text(80,46,'180',18,'r',-4)
    for x,y in((22,18),(138,14),(146,62),(18,70)):s.line(x-5,y,x+5,y,'w',1.8);s.line(x,y-5,x,y+5,'w',1.8)
@sk('killer',11)
def _(s):
    s.ell(80,44,31,29);s.raw([(60,66),(62,84),(98,84),(100,66)],'w');
    for x in(71,80,89):s.line(x,72,x,84,w=1.6)
    for x in(68,92):s.ell(x,46,8.5,c='r',w=2.6);s.ell(x,46,3,c='g')
    s.poly([(77,62),(80,56),(83,62)],'w',1.8);s.dart(30,96,80,'r',1.2);s.dart(130,96,100,'b',1.2)
@sk('shanghai',12)
def _(s):
    for w,y in((34,92),(44,64),(32,38)):s.raw([(80-w-10,y-4),(80-w,y+3),(80+w,y+3),(80+w+10,y-4)],'r',2.6);s.poly([(80-w+6,y+3),(80-w+12,y-12),(80+w-12,y-12),(80+w-6,y+3)],'w',2)
    s.poly([(68,26),(80,8),(92,26)],'r',2.6);s.line(80,8,80,0,'y');s.poly([(56,95),(56,108)],'w');s.poly([(104,95),(104,108)],'w')
    for t,x,y,c in(('S',20,32,'w'),('D',20,58,'g'),('T',20,84,'y')):s.text(x,y,t,18,c);s.line(28,y-6,36,y-6,'d',1.4)
    s.dart(120,46,196,'y',.6)
@sk('halveit',13)
def _(s):
    s.ell(58,56,38,a0=95,a1=265);s.ell(58,56,21,a0=95,a1=265,c='g',w=3);s.poly([(55,18),(62,32),(52,44),(62,58),(52,72),(61,84),(55,94)],'y',2.4)
    s.ell(94,58,38,a0=-85,a1=85,c='w');s.ell(94,58,21,a0=-85,a1=85,c='r',w=3);s.poly([(97,20),(104,34),(94,46),(104,60),(94,74),(103,86),(97,96)],'y',2.4);s.text(145,30,'½',30,'r',8)
@sk('empty_hist',14)
def _(s):
    s.poly([(30,14),(130,10),(132,82),(28,86),(30,14)]);s.poly([(36,20),(124,16),(126,76),(34,80),(36,20)],'d',1.4);s.line(80,20,80,76,'d',1.4)
    s.text(57,38,'HOME',11,'d');s.text(103,36,'AWAY',11,'d');s.text(57,64,'?',22,'y',-6);s.text(103,63,'?',22,'y',6);s.line(44,87,36,108);s.line(116,84,124,108)
    s.line(110,84,122,83,'w',3.4)
@sk('empty_stats',15)
def _(s):
    s.poly([(20,8),(20,96),(146,96)]);s.dart(124,22,-38,'g',1.0);s.raw([(26,86),(40,72),(50,79),(64,60),(76,64),(80,58)],'g',2.6)
    for i,h in enumerate((16,26,22,38)):s.poly([(92+i*13,96),(92+i*13,96-h),(101+i*13,96-h),(101+i*13,96)],'b',1.8);s.hatch(93+i*13,97-h,8,h-2,'b',5,1)
@sk('setup',16)
def _(s):
    s.board(112,42,36);s.poly([(20,34),(38,30),(42,64),(24,68),(20,34)]);s.ell(28,40,3,c='g');s.line(33,67,34,82);s.poly([(20,106),(34,82),(48,106)]);s.line(34,82,34,104,'d',1.4)
    s.raw([(44,42),(56,36),(72,30)],'g',1.6);s.raw([(46,54),(58,60),(76,68)],'g',1.6);s.owl(78,82,.55)
import json,os
if __name__=='__main__':
    os.makedirs('../art',exist_ok=True);t=0
    for n,v in D.items():open(f'../art/{n}.svg','w').write(v);t+=len(v)
    print(len(D),t//1024,'KB')
    open('p.html','w').write('<body style="margin:0;background:#14171c;display:grid;grid-template-columns:repeat(6,210px);gap:6px;color:#889;font:11px Arial">'+''.join(f'<div>{n}{v}</div>' for n,v in D.items()))
