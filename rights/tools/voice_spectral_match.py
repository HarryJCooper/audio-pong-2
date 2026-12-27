import pathlib,json,numpy as np,ctypes,concurrent.futures,subprocess
from scipy.io import wavfile
from scipy.signal import resample_poly
from scipy.spatial.distance import cdist
from math import gcd
A=pathlib.Path.home()/'Code/audio-pong-2-commercial-audit';W=pathlib.Path('/tmp/pong2-audit-work');V=pathlib.Path.home()/'Code/output/audio-pong-2-voices'; R=json.load(open(A/'evidence/voice-correlations.json'))
lib=ctypes.CDLL(str(W/'dtw.dylib'));lib.dtwc.argtypes=[ctypes.POINTER(ctypes.c_double),ctypes.c_int,ctypes.c_int];lib.dtwc.restype=ctypes.c_double
SR=8000;FSIZE=256;HOP=128;N=32
freq=np.fft.rfftfreq(FSIZE,1/SR);mel=lambda f:2595*np.log10(1+f/700); inv=lambda m:700*(10**(m/2595)-1); b=inv(np.linspace(mel(70),mel(3950),N+2));bank=np.array([np.maximum(0,np.minimum((freq-b[i])/(b[i+1]-b[i]),(b[i+2]-freq)/(b[i+2]-b[i+1]))) for i in range(N)]);window=np.hanning(FSIZE)
def ff(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','8000','-f','f32le','-']),dtype='<f4').astype(np.float64)
def wav(p):
 rate,x=wavfile.read(p);x=x.astype(float)/(2**15 if x.dtype==np.int16 else 1.);x=x.mean(axis=1) if x.ndim>1 else x
 if rate!=SR:g=gcd(rate,SR);x=resample_poly(x,SR//g,rate//g)
 return x
def feat(x):
 if len(x)<FSIZE:x=np.pad(x,(0,FSIZE-len(x)))
 frames=np.lib.stride_tricks.sliding_window_view(x,FSIZE)[::HOP].copy(); spec=np.abs(np.fft.rfft(frames*window))**2; melp=np.log(np.maximum(spec@bank.T,np.max(spec)*1e-7+1e-11));e=np.sum(frames*frames,axis=1);sel=np.flatnonzero(e>=max(np.max(e)*.008,1e-9))
 if len(sel):melp=melp[max(0,sel[0]-2):sel[-1]+3]
 # spectral shape insensitive to gain; normalized cosine spectral distance and deltas
 melp=melp-melp.mean(axis=1,keepdims=True); melp/=np.maximum(np.linalg.norm(melp,axis=1,keepdims=True),1e-9);d=np.diff(melp,axis=0,prepend=melp[0:1]);return np.concatenate((melp,d*.4),axis=1)
def match(n):
 x=feat(ff(W/'clips'/f'{n}.mp3')); vs=[]
 for t in (1,2,3):
  y=feat(wav(V/'takes'/str(t)/f'{n}.wav')); dist=cdist(x,y,metric='cosine');dist=np.nan_to_num(dist,nan=1.,posinf=1.,neginf=1.).astype(np.double,order='C');score=lib.dtwc(dist.ctypes.data_as(ctypes.POINTER(ctypes.c_double)),*dist.shape);vs.append({'take':t,'dtw_cost':score,'target_frames':len(x),'source_frames':len(y)})
 vs.sort(key=lambda a:a['dtw_cost']);return n,{'best':vs[0],'margin':vs[1]['dtw_cost']-vs[0]['dtw_cost'],'all':vs}
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex: matches=dict(ex.map(match,R))
(A/'evidence/voice-spectral-matches.json').write_text(json.dumps(matches,indent=2));known=[n for n,x in R.items() if x['best']['minimum_score']>=.92 and (x['best']['offset_span_samples'] or 0)<=80];print('waveform matches',len(known),'spectral take agrees',sum(matches[n]['best']['take']==R[n]['best']['take'] for n in known),'cost quantiles',np.quantile([matches[n]['best']['dtw_cost'] for n in known],[0,.5,.9,1]));print('all best costs',np.quantile([x['best']['dtw_cost'] for x in matches.values()],[0,.5,.8,.9,.95,1]));
for threshold in (.03,.04,.05,.06,.08,.1):print(threshold,sum(x['best']['dtw_cost']<=threshold for x in matches.values()),sum(x['best']['dtw_cost']<=threshold and x['margin']>=.01 for x in matches.values()))
for n,x in sorted(matches.items(),key=lambda a:a[1]['best']['dtw_cost'],reverse=True)[:40]:print(n,'dtw',round(x['best']['dtw_cost'],4),'margin',round(x['margin'],4),'wave',round(R[n]['best']['median_score'],3))
