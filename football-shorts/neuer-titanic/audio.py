import numpy as np,wave,subprocess
R=44100;D=56;N=R*D;rng=np.random.default_rng(3);t=np.arange(N)/R
sfx=np.zeros(N);mus=np.zeros(N)
def add(b,at,x,g=1):
    i=int(at*R);x=x[:max(0,N-i)];b[i:i+len(x)]+=x*g
def T(d):return np.arange(int(d*R))/R
def noise(d,lo,hi):
    n=int(d*R);f=np.fft.rfft(rng.standard_normal(n));q=np.fft.rfftfreq(n,1/R);f[(q<lo)|(q>hi)]=0;x=np.fft.irfft(f,n);return x/np.abs(x).max()
# sea bed, muted under water
sea=noise(D,80,900)*(.6+.4*np.sin(t*.9));g=np.ones(N);g[int(31.46*R):int(36.1*R)]=.25;g[int(51.5*R):]=.3;sfx+=sea*.05*g
def whoosh(at,d=.45,g=.3):x=T(d);add(sfx,at,noise(d,400,5000)*np.sin(np.pi*x/d)**2,g)
def splash(at,d=.7,g=.35):x=T(d);add(sfx,at,noise(d,300,7000)*np.exp(-x*6),g)
def thud(at,g=.8):x=T(.6);add(sfx,at,np.sin(2*np.pi*(45*x+12*(1-np.exp(-x*18))))*np.exp(-x*7),g)
def whistle(at,d,g=.16):x=T(d);e=np.minimum(1,np.minimum(x/.02,(d-x)/.04));add(sfx,at,np.sin(2*np.pi*2900*x+5*np.sin(2*np.pi*38*x))*e,g)
def horn(at,d=1.5,g=.16):
    x=T(d);e=np.minimum(1,np.minimum(x/.12,(d-x)/.3));add(sfx,at,sum(np.sin(2*np.pi*f*x)/k for f,k in[(98,1),(147,1.5),(196,2),(294,4)])*e,g)
def ding(at,f=1320,g=.13):x=T(.7);add(sfx,at,(np.sin(2*np.pi*f*x)+.4*np.sin(2*np.pi*f*2.01*x))*np.exp(-x*7),g)
def buzz(at,g=.12):x=T(.35);add(sfx,at,np.sign(np.sin(2*np.pi*130*x))*np.minimum(1,(.35-x)/.05),g)
whoosh(0,.4,.25);horn(3.7);whoosh(9.85);thud(9.95,.5);buzz(16.8);ding(18.2);whoosh(18.9,.8);
for k in np.arange(20.25,23,.15):splash(k,.16,.13)
splash(23,2.4,.2);whoosh(23,.7);thud(25.45,1);add(sfx,25.45,noise(.7,1500,9000)*np.exp(-T(.7)*9),.45)
ding(26.7);buzz(28.75);whoosh(29.9,1,.3);splash(30.85,1.3,.5);thud(30.85,.7)
for k in np.arange(31.7,36,.23):
    x=T(.12);add(sfx,k+rng.random()*.1,np.sin(2*np.pi*(300+rng.random()*300)*x*(1+3*x))*np.sin(np.pi*x/.12),.06)
whistle(36.12,.5);ding(37.4,880)
for k in(41,42.2,43.2):splash(k,.4,.13)
whistle(43.56,.18);whistle(43.8,.5);horn(44.9,1.5);ding(48.25);ding(48.4,1760);horn(46.7,1.1,.08);whoosh(51.4)
cr=noise(2.6,300,2500);add(sfx,53.2,cr*np.minimum(1,T(2.6)/.3)*np.exp(-T(2.6)*.7),.16)
# original sneaky plucked tune, 112 bpm, A minor
b=60/112;hz=lambda m:440*2**((m-69)/12)
def pl(at,m,d=.3,g=.1):x=T(d);add(mus,at,sum(np.sin(2*np.pi*hz(m)*k*x)/k**1.6 for k in range(1,6))*np.exp(-x*13)*np.minimum(1,x/.004),g)
ch=[(45,[57,60,64]),(41,[57,60,65]),(38,[57,62,65]),(40,[56,59,64])];mel=[69,None,72,71,69,None,64,None,69,None,72,74,76,None,None,None]
i=0;at=0
while at<55:
    c=ch[(i//8)%4];up=5 if at>44.8 else 0
    if i%4==0:pl(at,c[0]+up,.45,.3)
    elif i%4==2:pl(at,c[0]+7+up,.4,.2);[pl(at,n+up,.2,.06) for n in c[1]]
    m=mel[i%16]
    if m and (i//16)%2==0:pl(at,m+up,.35,.07)
    if i%2:add(mus,at,noise(.04,6000,12000)*np.exp(-T(.04)*90),.03)
    i+=1;at=i*b/2
for a,z in((28.06,29.6),(38.6,40.4)):mus[int(a*R):int(z*R)]*=.0   # comic silence
mus[-R:]*=np.linspace(1,0,R)
vo=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','vo.mp3','-ac','1','-ar',str(R),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
v=np.zeros(N);v[:len(vo)]=vo[:N];v*=.8/np.abs(v).max()
x=v+sfx*.55+mus*.38;x=np.tanh(x*1.05)
w=wave.open('mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((x*32000).astype(np.int16).tobytes());w.close()
for n,y in(('voice',v),('sfx',sfx*.55),('music',mus*.38)):print(n,'rms',round(float(np.sqrt((y**2).mean())),4),'peak',round(float(np.abs(y).max()),3))
