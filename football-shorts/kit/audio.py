"""python audio.py <episode>: script.txt -> build/timeline.json + build/mix.wav (free Kokoro voice, sound effects, music).
script.txt, one spoken line per row:  He takes | *a run-up. ~whoosh@1
  |  caption break    *  yellow caption    ~sound@chunk  effect at the start of that caption (+0.3 shifts it)    ~hush  no music on this line    ~pause@0.5  extra silence after"""
import sys,re,json,pathlib,numpy as np,soundfile as sf
R=44100;here=pathlib.Path(__file__).parent;ep=here.parent/'episodes'/sys.argv[1];(ep/'build').mkdir(exist_ok=True)
rng=np.random.default_rng(3);T=lambda d:np.arange(int(d*R))/R
def noise(d,lo,hi):
    n=int(d*R);f=np.fft.rfft(rng.standard_normal(n));q=np.fft.rfftfreq(n,1/R);f[(q<lo)|(q>hi)]=0;x=np.fft.irfft(f,n);return x/np.abs(x).max()
def whoosh(d=.5):x=T(d);return noise(d,400,5000)*np.sin(np.pi*x/d)**2*.35
def splash(d=.8):return noise(d,300,7000)*np.exp(-T(d)*6)*.4
def thud():x=T(.6);return np.sin(2*np.pi*(45*x+12*(1-np.exp(-x*18))))*np.exp(-x*7)*.9
def kick():x=T(.3);y=thud()*.8;y[:len(x)]+=noise(.3,1000,6000)*np.exp(-x*40)*.4;return y
def crash():y=noise(1.4,60,5000)*np.exp(-T(1.4)*3)*.6;y[:len(thud())]+=thud();return y
def whistle(d=.5):x=T(d);return np.sin(2*np.pi*2900*x+5*np.sin(2*np.pi*38*x))*np.minimum(1,np.minimum(x/.02,(d-x)/.04))*.16
def ding():x=T(.7);return(np.sin(2*np.pi*1320*x)+.4*np.sin(2*np.pi*2653*x))*np.exp(-x*7)*.13
def buzz():x=T(.35);return np.sign(np.sin(2*np.pi*130*x))*np.minimum(1,(.35-x)/.05)*.12
def boing():x=T(.6);return np.sin(2*np.pi*(180*x+260*x*x)+3*np.sin(2*np.pi*11*x))*np.exp(-x*5)*.3
def cheer():x=T(2.6);return noise(2.6,300,2500)*np.minimum(1,x/.3)*np.exp(-x*.7)*.2
def laugh():x=T(1.3);return noise(1.3,350,1800)*(.5+.5*np.sign(np.sin(2*np.pi*6*x)))*np.exp(-x*1.2)*.2
FX=dict(whoosh=whoosh,splash=splash,thud=thud,kick=kick,crash=crash,whistle=whistle,ding=ding,buzz=buzz,boing=boing,cheer=cheer,laugh=laugh)
def parse(row):
    fx=re.findall(r'~(\w+)(?:@([\d.]+))?(?:\+([\d.]+))?',row);row=re.sub(r'~\S+','',row).strip()
    ch=[c.strip() for c in row.split('|')];return ch,[(n,a,float(s or 0)) for n,a,s in fx]
rows=[parse(r) for r in (ep/'script.txt').read_text().splitlines() if r.strip() and r[0]!='#']
for ch,fx in rows:
    for n,a,_ in fx:
        assert n in FX or n in('hush','pause'),f'unknown sound {n}'
        assert n not in FX or int(a or 0)<len(ch),f'{n}@{a}: no such caption in {ch}'
# spoken spelling for names George gets wrong; captions keep the real one. Check new names with K.tokenizer.phonemize(name,'en-gb')
SAY={'Baggio':'Badjo'}
def flow(a,r,stops):
    """Kokoro stops for breath mid-sentence. Keep the longest `stops` silences (real punctuation, max 0.18 s) and close the rest to 0.03 s."""
    w=r//100;q=np.array([np.abs(a[i:i+w]).max() for i in range(0,len(a)-w+1,w)])<.012
    e=np.flatnonzero(np.diff(np.r_[0,q,0]));h=[(i*w,j*w) for i,j in zip(e[::2],e[1::2]) if j-i>=6 and i>0 and j<len(q)]
    keep=sorted(h,key=lambda x:x[0]-x[1])[:stops];f=np.linspace(0,1,r//200);out=[];at=0
    for i,j in h:
        n=min(j-i,int(r*(.18 if (i,j) in keep else .03)))//2;x=a[at:i+n].copy();y=a[j-n:j]
        x[-len(f):]*=f[::-1];a[j-n:j-n+len(f)]*=f;out.append(x);at=j-n
    a=np.concatenate([*out,a[at:]]);a[:len(f)]*=f;a[-len(f):]*=f[::-1];return a
_t=np.r_[np.ones(4800),np.zeros(7200),np.ones(4800),np.zeros(7200),np.ones(4800)];assert abs(len(flow(_t,24000,1))-(14400+4320+720))<500
def resample(a,r):n=int(len(a)*R/r);return np.fft.irfft(np.r_[np.fft.rfft(a),np.zeros(n//2+1-len(a)//2-1)],n)*n/len(a)
from kokoro_onnx import Kokoro
K=Kokoro(str(here/'voice/kokoro-v1.0.onnx'),str(here/'voice/voices-v1.0.bin'))
t=0;lines=[];vo=[];sf_=[];hush=[]
for ch,fx in rows:
    say=' '.join(c.lstrip('*') for c in ch)
    for k,x in SAY.items():say=say.replace(k,x)
    a,r=K.create(say,voice='bm_george',speed=1.06,lang='en-gb')
    on=np.nonzero(np.abs(a)>.012)[0];a=a[max(0,on[0]-400):on[-1]+900];a=resample(flow(a.astype(float),r,len(re.findall(r'[.,?!;:](?=\s)',say))),r);d=len(a)/R
    # shortcut: caption times follow letter counts inside a line, use word timestamps if captions ever drift
    w=np.array([len(re.sub(r'\W','',c))+2*c.count(' ')+3*len(re.findall(r'[.,?!]',c[:-1])) for c in ch],float);e=np.cumsum(w)/w.sum()*d
    gap=.2+sum(float(x or .5) for n,x,_ in fx if n=='pause');s=[t,*(t+e[:-1])]
    lines.append(dict(a=t,b=t+d+gap,chunks=[dict(a=x,b=y,s=c.lstrip('*').upper(),y=c[0]=='*') for c,x,y in zip(ch,s,[*s[1:],t+d+min(gap,.3)])]))
    vo.append((t,a));sf_+=[(s[int(x or 0)]+o,FX[n]()) for n,x,o in fx if n in FX]
    if any(n=='hush' for n,*_ in fx):hush.append((t,t+d+gap))
    t+=d+gap
D=round(t+1.4,2);N=int(D*R);assert D<59.5,f'{D}s is too long for a Short'
v,s,m=np.zeros(N),np.zeros(N),np.zeros(N)
def add(b,at,x,g=1):i=int(at*R);x=x[:max(0,N-i)];b[i:i+len(x)]+=x*g
for a,x in vo:add(v,a,x)
for a,x in sf_:add(s,a,x)
def pl(at,n,d=.3,g=.1):x=T(d);f=440*2**((n-69)/12);add(m,at,sum(np.sin(2*np.pi*f*k*x)/k**1.6 for k in range(1,6))*np.exp(-x*13)*np.minimum(1,x/.004),g)
# original sneaky plucked tune; the episode name picks the key so days don't all sound the same
up=sum(map(ord,ep.name))%7-3;ch=[(45,[57,60,64]),(41,[57,60,65]),(38,[57,62,65]),(40,[56,59,64])];mel=[69,None,72,71,69,None,64,None,69,None,72,74,76,None,None,None]
for i in range(int((D-1)/(30/112))):
    q=i*30/112;c=ch[(i//8)%4]
    if i%4==0:pl(q,c[0]+up,.45,.3)
    elif i%4==2:pl(q,c[0]+7+up,.4,.2);[pl(q,n+up,.2,.06) for n in c[1]]
    if mel[i%16] and(i//16)%2==0:pl(q,mel[i%16]+up,.35,.07)
    if i%2:add(m,q,noise(.04,6000,12000)*np.exp(-T(.04)*90),.03)
for a,b in hush:m[int(a*R):int(b*R)]=0
m[-R:]*=np.linspace(1,0,R);v*=.8/np.abs(v).max()
sf.write(ep/'build/mix.wav',np.tanh((v+s*.55+m*.38)*1.05)*.97,R)
(ep/'build/timeline.json').write_text(json.dumps(dict(dur=D,lines=lines)))
for i,l in enumerate(lines):print(i,round(l['a'],2),[c['s'] for c in l['chunks']])
print('duration',D)
