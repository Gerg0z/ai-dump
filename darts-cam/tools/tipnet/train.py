import torch,torch.nn as nn,torch.nn.functional as F,glob,sys,time
class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.a=nn.Conv2d(6,24,5,2,2);s.b=nn.Conv2d(24,32,3,1,1);s.c=nn.Conv2d(32,48,3,2,1);s.d=nn.Conv2d(48,48,3,1,1);s.e=nn.Conv2d(48,48,3,1,2,dilation=2);s.f=nn.Conv2d(48,48,3,1,4,dilation=4);s.g=nn.Conv2d(80,32,3,1,1);s.h=nn.Conv2d(32,3,1)
    def forward(s,x):
        x=F.relu(s.a(x));b=F.relu(s.b(x));y=F.relu(s.c(b));y=y+F.relu(s.d(y));y=y+F.relu(s.e(y));y=y+F.relu(s.f(y))
        y=torch.cat([b,F.interpolate(y,scale_factor=2)],1);return s.h(F.relu(s.g(y)))
def prep(c,r):
    # brightness of the old picture sets the scale, so dim rooms look like bright ones
    c=c.float()/255;r=r.float()/255
    k=(r.mean(1).flatten(1).topk(480,1)[0][:,-1]).clamp(min=.08)[:,None,None,None]
    c=c/k;r=r/k
    return torch.cat([c-.5,(c-r)*2],1)
gx=(torch.arange(40)*2-39.).float();gy=(torch.arange(20)*2-19.).float()
CX=gx.repeat(20);CY=gy.repeat_interleave(40)
def decode(o):
    h=o[:,0].flatten(1);p=h.softmax(1);i=p.argmax(1);B=torch.arange(len(o))
    # average over the peak's surroundings
    w=p*(((CX[None]-CX[i][:,None])**2+(CY[None]-CY[i][:,None])**2)<20);m=w.sum(1);w=w/m[:,None]
    ox=o[:,1].flatten(1);oy=o[:,2].flatten(1)
    return torch.stack([(w*(CX+ox*4)).sum(1),(w*(CY+oy*4)).sum(1)],1),m
def loss(o,l):
    h=o[:,0].flatten(1);d2=(CX[None]-l[:,:1])**2+(CY[None]-l[:,1:])**2
    t=torch.exp(-d2/(2*1.5**2));t=t/t.sum(1,keepdim=True).clamp(min=1e-6);ok=((l[:,0].abs()<38)&(l[:,1].abs()<18)).float()
    ce=-(t*h.log_softmax(1)).sum(1);n=(d2<30).float()
    of=((o[:,1].flatten(1)*4-(l[:,:1]-CX)).abs()+(o[:,2].flatten(1)*4-(l[:,1:]-CY)).abs())*n
    return ((ce+.25*of.sum(1)/n.sum(1).clamp(min=1))*ok).mean()
if __name__=='__main__':
    secs=float(sys.argv[1]);torch.manual_seed(0)
    D=[torch.load(f) for f in sorted(glob.glob('d*_*.pt'))];C,R,L=[torch.cat([d[i] for d in D]) for i in range(3)]
    V=1500;pm=torch.randperm(len(C));C,R,L=C[pm],R[pm],L[pm];print(len(C),flush=True)
    n=Net()
    if len(sys.argv)>2:n.load_state_dict(torch.load(sys.argv[2]))
    op=torch.optim.AdamW(n.parameters(),lr=2e-3,weight_decay=1e-4);t0=time.time();it=0;BS=64
    def val():
        with torch.no_grad():
            p,m=decode(n(prep(C[:V],R[:V])));e=(p-L[:V]).norm(dim=1);return f'med {e.median():.2f} <2mm {(e<2).float().mean():.3f} <4mm {(e<4).float().mean():.3f}'
    last=0
    while True:
        el=time.time()-t0
        if el>secs:break
        for q in op.param_groups:q['lr']=2.5e-3*min(1,it/200+.02)*max(.01,(1-el/secs))
        i=torch.randint(V,len(C),(BS,));c,r,l=C[i],R[i],L[i].clone()
        if torch.rand(1)<.5:c,r,l=c.flip(2),r.flip(2),l*torch.tensor([1,-1.])
        x=prep(c,r)
        g=1+torch.randn(BS,3,1,1)*.06;x=torch.cat([(x[:,:3]+.5)*g-.5,x[:,3:]*g],1)
        z=loss(n(x),l);op.zero_grad();z.backward();torch.nn.utils.clip_grad_norm_(n.parameters(),1.);op.step();it+=1
        if el-last>60:last=el;torch.save(n.state_dict(),"net.pt");print(it,round(el),round(z.item(),3),val(),flush=True)
    print('end',it,val());torch.save(n.state_dict(),'net.pt')
