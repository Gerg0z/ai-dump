# Simulated close-ups of a dart in a board, flattened to the board plane, 1 px = 1 mm,
# turned so the dart runs along +x with its point roughly at the middle. Units: mm.
import torch, math
W,Hh=80,40
ORD=torch.tensor([20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5])
def U(B,a,b,*s): return torch.rand(B,*s)*(b-a)+a
def norm(v): return v/v.norm(dim=-1,keepdim=True)
def segdist(P,A,rA):
    # P: B,N,2; A: B,K,2 polyline; rA: B,K radii -> signed distance (min), param along
    a,b=A[:,:-1],A[:,1:]; d=b-a; L=(d*d).sum(-1).clamp(min=1e-6)
    ap=P[:,:,None]-a[:,None]; t=((ap*d[:,None]).sum(-1)/L[:,None]).clamp(0,1)
    q=ap-t[...,None]*d[:,None]; ds=(q*q).sum(-1).clamp(min=1e-9).sqrt()
    r=rA[:,None,:-1]*(1-t)+rA[:,None,1:]*t; sd=ds-r
    m,i=sd.min(-1); tt=(i+t.gather(-1,i[...,None])[...,0])/(A.shape[1]-1)
    lat=(q.gather(2,i[...,None,None].expand(-1,-1,1,2))[:,:,0]).norm(dim=-1)/r.gather(-1,i[...,None])[...,0].clamp(min=.1)
    return m,tt,lat
def dart(B,T,C):
    n=48; h_total=130.
    pt=U(B,17,33); bl=U(B,38,54); 
    h=torch.linspace(0,1,n)[None]*h_total
    # denser near the board
    h=h_total*(torch.linspace(0,1,n)[None]**1.6).expand(B,-1)
    tilt=torch.stack([torch.randn(B)*.11,torch.randn(B)*.11-.10],-1)   # y up is negative
    X=torch.cat([T[:,None]+tilt[:,None]*h[...,None],h[...,None]],-1)
    br=U(B,2.7,3.9)[:,None]; sr=U(B,1.7,2.9)[:,None]
    e=pt[:,None]; tp=U(B,2,7)[:,None]
    r=torch.where(h<e, 0.55+.65*(h/e).clamp(0,1), torch.where(h<e+tp, 1.2+(br-1.2)*((h-e)/tp).clamp(0,1), torch.where(h<e+bl[:,None],br,sr)))
    fl=(torch.rand(B)<.8)[:,None]; r=torch.where((h>e+bl[:,None]+U(B,28,45)[:,None])&fl, U(B,9,17)[:,None].expand_as(r)*torch.rand(B)[:,None].clamp(min=.25), r)
    return X,r,pt,bl,h_total
def project(X,r,S):
    k=S[:,None,2]/(S[:,None,2]-X[...,2]).clamp(min=20)
    P=S[:,None,:2]+(X[...,:2]-S[:,None,:2])*k[...,None]
    return P,r*k
def board(P,pal,seed,noise):
    # P: B,N,2 board mm -> B,N,3
    r=P.norm(dim=-1); a=torch.rad2deg(torch.atan2(P[...,0],-P[...,1])); a=(a+9)%360
    i=(a/18).floor().long()%20; odd=(i%2).bool()
    aa=.35
    da=torch.minimum(a%18,18-a%18)*math.pi/180*r
    def sm(x): return torch.sigmoid(x/aa)
    blk,cre,red,grn,out,wire=[pal[:,None,k] for k in range(6)]
    single=torch.where(odd[...,None],cre,blk); ring=torch.where(odd[...,None],grn,red)
    inring=(sm(r-99)*sm(107-r)+sm(r-162)*sm(170-r))[...,None]
    c=single*(1-inring)+ring*inring
    o=sm(r-170)[...,None]; c=c*(1-o)+out*o
    b2=sm(15.9-r)[...,None]; c=c*(1-b2)+grn*b2; b1=sm(6.35-r)[...,None]; c=c*(1-b1)+red*b1
    ww=noise['ww'][:,None]
    wd=torch.stack([torch.where((r>16)&(r<171),da,torch.full_like(da,9.))]+[(r-q).abs() for q in(15.9,6.35,99,107,162,170)],-1).min(-1)[0]
    wm=(torch.sigmoid((ww-wd)/.3)*noise['wa'][:,None])[...,None]
    c=c*(1-wm)+wire*wm
    return c,r
def smooth(B,k,s):
    n=torch.randn(B,1,max(2,Hh//k+2),max(2,W//k+2)); return torch.nn.functional.interpolate(n,(Hh,W),mode='bicubic',align_corners=False)*s
def batch(B):
    # camera: 30-90 cm away, mostly from the left, 15-60 degrees off
    d=U(B,320,900); az=-U(B,.2,1.05)*torch.where(torch.rand(B)<.93,1.,-1.); el=torch.randn(B)*.16
    C=torch.stack([d*torch.sin(az)*torch.cos(el),d*torch.sin(el),d*torch.cos(az)*torch.cos(el)],-1)
    rr=torch.where(torch.rand(B)<.35,U(B,88,175),torch.sqrt(torch.rand(B))*178)
    near20=torch.rand(B)<.3; an=torch.where(near20,torch.randn(B)*.25,U(B,0,2*math.pi))
    T=torch.stack([rr*torch.sin(an),-rr*torch.cos(an)],-1)
    X,r,pt,bl,_=dart(B,T,C); P,rp=project(X,r,C)
    # observed axis: from the barrel towards the point
    k=26; ax=norm(P[:,0]-P[:,k]); an2=torch.randn(B)*.07; c,s=an2.cos(),an2.sin(); ax=torch.stack([ax[:,0]*c-ax[:,1]*s,ax[:,0]*s+ax[:,1]*c],-1)
    ay=torch.stack([-ax[:,1],ax[:,0]],-1)
    # rough point: anywhere from the front of the barrel to well past the point
    ot=torch.where(torch.rand(B)<.7,U(B,-30,12),U(B,-32,32)); os=torch.randn(B)*2.2
    O=T+ax*ot[:,None]+ay*os[:,None]
    gx=torch.arange(W)-W/2+.5; gy=torch.arange(Hh)-Hh/2+.5
    G=torch.stack(torch.meshgrid(gy,gx,indexing='ij')[::-1],-1).reshape(1,-1,2)
    P0=O[:,None]+G[...,:1]*ax[:,None]+G[...,1:]*ay[:,None]
    # colours in linear-ish 0..1
    j=lambda c,s:(torch.tensor(c)[None]+torch.randn(B,3)*s).clamp(.01,1)
    sat=U(B,.5,1.1)[:,None]
    def ds(c): m=c.mean(-1,keepdim=True); return (m+(c-m)*sat).clamp(.01,1)
    pal=torch.stack([j([.09,.09,.085],.025),ds(j([.80,.73,.56],.06)),ds(j([.66,.07,.15],.05)),ds(j([.12,.52,.22],.06)),j([.06,.06,.065],.02),j([.55,.55,.52],.12)],1)
    nz=dict(ww=U(B,.3,.75),wa=U(B,.15,.9))
    mis=torch.randn(B,2)*.45
    bg1,rad=board(P0,pal,0,nz); bg0,_=board(P0+mis[:,None],pal,0,nz)
    tex=(smooth(B,2,.035)+smooth(B,8,.05)).reshape(B,-1,1); bg1=bg1*(1+tex); bg0=bg0*(1+tex)
    # small dark holes and cracks already in the board
    hc=torch.rand(B,6,2)*torch.tensor([W,Hh])-torch.tensor([W/2,Hh/2]); hd=((G[:,:,None]-hc[:,None])**2).sum(-1).sqrt(); hm=(torch.sigmoid((.8-hd)/.3)*(torch.rand(B,6)<.4)[:,None]).amax(-1)[...,None]*.6
    bg1=bg1*(1-hm); bg0=bg0*(1-hm)
    # writing outside the double
    st=torch.sin(P0[...,0]*.35+U(B,0,6,1))*torch.sin(P0[...,1]*.4+U(B,0,6,1)); wr=((st>.72)&(rad>178)).float()[...,None]*U(B,.3,.9)[:,None,None]; bg1=bg1*(1-wr)+wr; bg0=bg0*(1-wr)+wr
    # lamps
    nl=5; sh=torch.ones(B,P0.shape[1],1); shc=torch.ones(B,P0.shape[1],3)
    ld=torch.exp(U(B,math.log(250),math.log(2800),nl)); th=U(B,.12,1.25,nl); ph=U(B,0,2*math.pi,nl); 
    up=torch.rand(B,nl)<.65; ph=torch.where(up,-math.pi/2+torch.randn(B,nl)*.8,ph)
    on=torch.rand(B,nl)<torch.tensor([.95,.6,.4,.25,.15]); st=torch.where(torch.rand(B,nl)<.4,U(B,.06,.3,nl),U(B,.2,.75,nl))*on
    def shadow(X,r):
        out=torch.ones(B,P0.shape[1],3)
        for q in range(nl):
            Ls=torch.stack([ld[:,q]*th[:,q].sin()*ph[:,q].cos(),ld[:,q]*th[:,q].sin()*ph[:,q].sin(),ld[:,q]*th[:,q].cos()],-1)
            Ls[:,2]=Ls[:,2].clamp(min=180)
            S,rs=project(X[:,ix],r[:,ix],Ls); m,t,_=segdist(P0,S,rs); t=torch.tensor(ix,dtype=torch.float)[(t*(len(ix)-1)).long().clamp(max=len(ix)-1)]/47+ (t*(len(ix)-1)%1)*4/47
            pen=.3+130*t**1.6*pn[:,q,None]; cov=torch.sigmoid(-m/pen)*torch.clamp((rs[:,:1]*0+2.2)/(2.2+pen),max=1)
            tint=tn[:,q]
            out=out*(1-st[:,q,None,None]*cov[...,None]*tint[:,None])
        return out
    ix=list(range(0,48,4))+[47]
    pn=U(B,.004,.07,nl); tn=1+torch.randn(B,nl,3)*.18; tn=torch.where((torch.rand(B,nl)<.25)[...,None],tn*torch.tensor([.55,1.,1.5]),tn)
    jx=list(range(0,34,2))+[36,40,44,47]
    def paint(img,P,rp,pt,bl,h=130.):
        m,t,lat=segdist(P0,P[:,jx],rp[:,jx]); q_=(t*(len(jx)-1)); jj=torch.tensor(jx,dtype=torch.float); q0=q_.long().clamp(max=len(jx)-2); t=(jj[q0]+(q_-q0)*(jj[q0+1]-jj[q0]))/47; hh=130*t**1.6
        cov=torch.sigmoid(-m/.3)[...,None]
        steel=torch.where(torch.rand(B)<.75,U(B,.12,.75),U(B,.03,.2)); steel=(steel[:,None]+torch.randn(B,3)*.02)
        bar=torch.where(torch.rand(B)<.6,U(B,.08,.35),U(B,.05,.8)); bar=bar[:,None]+torch.randn(B,3)*torch.where(torch.rand(B)<.75,.02,.15)[:,None]
        sha=U(B,.05,.95)[:,None]+torch.randn(B,3)*.12
        isP=(hh<pt[:,None])[...,None]; isB=(hh<(pt+bl)[:,None])[...,None]
        band=1+(torch.sin(hh*U(B,1.2,3.5)[:,None])*U(B,0,.35)[:,None])[...,None]
        col=torch.where(isP,steel[:,None].expand(-1,hh.shape[1],-1),torch.where(isB,bar[:,None]*band,sha[:,None].expand(-1,hh.shape[1],-1)))
        side=(1.15-.55*lat.clamp(0,1)*U(B,0,1)[:,None])[...,None]
        a=torch.where(isP,U(B,.65,1)[:,None,None],torch.ones(1))
        return img*(1-cov*a)+(col*side).clamp(.005,1.2)*cov*a
    # another dart that was there before
    oth=(torch.rand(B)<.35)
    T2=T+torch.where((torch.rand(B)<.6)[:,None],torch.randn(B,2)*16,torch.randn(B,2)*60); X2,r2,pt2,bl2,_=dart(B,T2,C); r2=r2*oth[:,None]-(~oth)[:,None]*50.
    P2,rp2=project(X2,r2.clamp(min=0),C); rp2=torch.where(oth[:,None],rp2,torch.full_like(rp2,-99.))
    s2=torch.where(oth[:,None,None],shadow(X2,r2.clamp(min=0)),torch.ones(1))
    s1=shadow(X,r)
    cur=bg1*s1*s2; ref=bg0*s2
    # the older dart keeps the same look in both pictures
    rs=torch.get_rng_state(); ref=paint(ref,P2,rp2,pt2,bl2); torch.set_rng_state(rs); cur=paint(cur,P2,rp2,pt2,bl2)
    cur=paint(cur,P,rp,pt,bl)
    lum=(1+smooth(B,30,.12)).reshape(B,-1,1); cur=cur*lum; ref=ref*lum
    def toimg(a): return a.reshape(B,Hh,W,3).permute(0,3,1,2)
    cur,ref=toimg(cur),toimg(ref)
    # picture blur: stronger along the foreshortened direction
    f=torch.cos(torch.atan2(C[:,:2].norm(dim=-1),C[:,2])); base=torch.where(torch.rand(B)<.5,U(B,.25,.75),U(B,.6,1.35)); v=norm(-C[:,:2]); vx=(v*ax).sum(-1); vy=(v*ay).sum(-1)
    s1_=base/f.clamp(min=.4); s2_=base; q=torch.arange(-4,5).float(); yy,xx=torch.meshgrid(q,q,indexing='ij')
    u=xx[None]*vx[:,None,None]+yy[None]*vy[:,None,None]; w=-xx[None]*vy[:,None,None]+yy[None]*vx[:,None,None]
    K=torch.exp(-.5*((u/s1_[:,None,None])**2+(w/s2_[:,None,None])**2)); K=K/K.sum((1,2),keepdim=True)
    def blur(a):
        z=torch.nn.functional.pad(a,(4,4,4,4),mode='replicate').reshape(1,B*3,Hh+8,W+8)
        return torch.nn.functional.conv2d(z,K[:,None].repeat_interleave(3,0),groups=B*3).reshape(B,3,Hh,W)
    cur,ref=blur(cur),blur(ref)
    expo=torch.exp(torch.log(torch.tensor(.95))+torch.randn(B)*.4).clamp(.3,1.3)[:,None,None,None]; wb=(1+torch.randn(B,3)*.08)[...,None,None]; ga=U(B,.6,1.05)[:,None,None,None]
    e2=(1+torch.randn(B)*.025)[:,None,None,None]
    cur=(cur*expo*wb*e2).clamp(1e-4,1)**ga; ref=(ref*expo*wb).clamp(1e-4,1)**ga
    ns=U(B,.002,.03)[:,None,None,None]
    def noise(a): return (a+torch.randn_like(a)*ns+(torch.nn.functional.interpolate(torch.randn(B,3,Hh//2,W//2),scale_factor=2)*ns*.6)).clamp(0,1)
    cur,ref=noise(cur),noise(ref)
    dl=T-O; lab=torch.stack([(dl*ax).sum(-1),(dl*ay).sum(-1)],-1)
    return cur,ref,lab
if __name__=='__main__':
    import numpy as np; from PIL import Image
    torch.manual_seed(3); import time; t=time.time(); c,r,l=batch(48); print(time.time()-t)
    o=Image.new('RGB',(6*330,8*170))
    for k in range(24):
        for m,a in enumerate((r[k],c[k])):
            im=(a.permute(1,2,0).numpy()*255).astype('uint8').copy()
            if m==0:
                x,y=int(round(l[k,0].item()+39.5)),int(round(l[k,1].item()+19.5)); 
                if 0<=x<80 and 0<=y<40: im[y,x]=[255,0,255]
            o.paste(Image.fromarray(im).resize((320,160),0),((k%6)*330,((k//6)*2+m)*170))
    o.save('g.png')

