
import torch,sys,time,gen
k=int(sys.argv[1]);secs=float(sys.argv[2]);torch.set_num_threads(1);torch.manual_seed(1000+k+int(sys.argv[3])*10)
t=time.time();O=[];n=0
while time.time()-t<secs:
    c,r,l=gen.batch(32);O.append((( c*255).round().byte(),(r*255).round().byte(),l));n+=32
torch.save([torch.cat(x) for x in zip(*O)],f'd{sys.argv[3]}_{k}.pt');print(n)
