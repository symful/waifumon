"""Hitung ulang metrik video lokal. Tidak mengambil sumber eksternal."""
from pathlib import Path
import json, hashlib, sys, os
import subprocess as sp
import numpy as np

def measure(a):
 n=len(a)
 if n<864:raise ValueError('video short '+str(n))
 # Pisahkan selisih intensitas mentah dan selisih setelah koreksi pergeseran global.
 Y=(a[:,:,:,1].astype('float32')*.58+a[:,:,:,0]*np.float32(.3)+a[:,:,:,2]*np.float32(.12))
 diff=np.abs(np.diff(Y,axis=0))
 raw=diff.mean((1,2))
 edge=np.abs(np.diff(Y,axis=2))
 edgepct=(edge>34).mean()
 flash=Y.mean((1,2))
 z=Y.reshape(n,18,5,32,5).mean((2,4))
 best=np.full(n-1,500.)
 shift=np.zeros(n-1)
 for i in range(-2,3):
  for j in range(-2,3):
   r=np.abs(z[1:,2:-2,2:-2]-z[:-1,2+i:16+i,2+j:30+j]).mean((1,2))
   good=r<best
   best[good]=r[good]
   shift[good]=np.hypot(i,j)
 cuts=[0]
 for i in np.where((best>29)&(raw>34)&(best>=np.maximum(np.roll(best,1),np.roll(best,-1))))[0]:
  if i+1-cuts[-1]>3: cuts.append(int(i+1))
 cuts.append(n)
 # Cari gerakan berkelanjutan dalam tiga bagian sambil menghindari pergantian adegan.
 marks=[]
 for lo,hi in zip([0,n//3,2*n//3],[n//3,2*n//3,n]):
  candidates=[]
  for i in range(lo,hi-13,3):
   win=best[i:i+12]
   score=np.median(win)-.4*np.std(win)-max(0,win.max()-27)
   if np.any(np.abs(np.diff(flash[i:i+12]))>27):score-=24
   candidates.append((score,i))
  marks.append(int(max(candidates)[1]))
 k=best<29
 out={'samples':n,'time':n/12,'segments':len(cuts)-1,'cuts':cuts,'focus':marks,
 'edge':edgepct*100,'low':(Y<54).mean()*100,'high':(Y>195).mean()*100,'contrast':Y.std((1,2)).mean(),'motion':np.median(raw[k]),'local':np.median(best[k]),'busy':(best[k]>8).mean()*100,'hold':(raw<1.5).mean()*100,'pan':(shift[k]>0).mean()*100,'delta90':np.percentile(raw[k],90)}
 for key in out:
  if isinstance(out[key],np.floating):out[key]=round(float(out[key]),3)
 return out

def analyze(path):
 args = [os.environ.get('FFMPEG','ffmpeg'),'-nostdin','-loglevel','error','-threads','2','-xerror',
         '-i',str(path),'-an','-sn','-vf','fps=12,scale=160:90:flags=bilinear,format=rgb24',
         '-threads','1','-f','rawvideo','pipe:1']
 buf=sp.check_output(args)
 arr=np.frombuffer(buf,dtype=np.uint8).reshape(-1,90,160,3)
 return {'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),**measure(arr)}

if __name__=='__main__':
 for arg in sys.argv[1:]:
  print(json.dumps(analyze(Path(arg))))
