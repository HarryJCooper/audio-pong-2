import pathlib,json,subprocess,hashlib,math,numpy as np
from scipy.signal import resample,resample_poly,butter,sosfilt,fftconvolve,correlate
from scipy.io.wavfile import read,write
p=pathlib.Path('/tmp/pong2-clearance-crowd');out=p/'delivery';take=p/'takes';old=pathlib.Path('/tmp/pong2-audit-work/clips');SR=44100;rng=np.random.default_rng(88312)
ap=pathlib.Path('/tmp/pb2-commercial-audit/package/public/sounds/opengameart/applause-1.mp3')
assert hashlib.sha256(ap.read_bytes()).hexdigest()=='2c2d431f6d94cc78f0514756bdbc09715df4ad302fa573221575ffd8031686c8'
rows=json.loads((p/'manifest.json').read_text());receipt={'model':'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit','revision':'5c390979e4b93af5f2932f90742ca99c7dd04687','model_license':'Apache-2.0','model_card':'https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit','applause':{'local_source':str(ap),'sha256':hashlib.sha256(ap.read_bytes()).hexdigest(),'license':'CC0-1.0','package':'game-sound-effects 0.2.6','source_register':'zuujis-cc0/opengameart-sound-effect-10/applause-in-a-large-hall-or-church/applause-clapping-church-crowd-immersive.wav'},'effects':{}}
def ld(f,ch=1):
 a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-ac',str(ch),'-ar',str(SR),'-f','f32le','-']),np.float32).astype(float)
 return a if ch==1 else a.reshape(-1,ch)
def rms(a):return float(np.sqrt(np.mean(a*a)))
def stats(a):
 return dict(duration_s=len(a)/SR,channels=1 if a.ndim==1 else a.shape[1],rms_dbfs=round(20*np.log10(max(1e-9,rms(a))),2),peak_dbfs=round(20*np.log10(max(1e-9,np.abs(a).max())),2),clipped_samples=int((np.abs(a)>=.999).sum()))
def filt(x,f,kind,o=2):return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
def gainmatch(a,target,ceil=.84):
 a=a/(rms(a)+1e-10)*target
 # preserve dynamic texture while preventing overs; gentle ceiling for superposed crowd
 if np.max(np.abs(a))>ceil:a=ceil*np.tanh(a/ceil*1.25)
 a*=min(target/(rms(a)+1e-10),ceil/(np.abs(a).max()+1e-10))
 return a
def fade(x,ms=20):
 n=min(len(x)//4,int(ms/1000*SR));x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);return x
def pack(k,a,source,extra={}):
 o=ld(old/(k+'.mp3'),1 if a.ndim==1 else 2);oldstat=stats(o)
 f=out/(k+'.wav');write(f,SR,(np.clip(a,-.98,.98)*32767).astype(np.int16));mp=out/(k+'.mp3')
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(f),'-ac',str(1 if a.ndim==1 else 2),'-ar',str(SR),'-c:a','libmp3lame','-b:a','64k' if a.ndim==1 else '80k','-id3v2_version','0','-write_id3v1','0',str(mp)],check=True)
 d=ld(mp,1 if a.ndim==1 else 2);st=stats(d);assert abs(st['duration_s']-oldstat['duration_s'])<.02 and st['clipped_samples']==0,(k,st,oldstat)
 receipt['effects'][k]={'source':source,'old_measurement':oldstat,'new_measurement':st,'mp3_bytes':mp.stat().st_size,'mp3_sha256':hashlib.sha256(mp.read_bytes()).hexdigest(),'wav_sha256':hashlib.sha256(f.read_bytes()).hexdigest(),**extra};print(k,st,flush=True)
# Separate original crowd roles, many independently offset/pitched positions. Create new crowd
# ambience entirely from authored takes and a newly seeded stochastic room IR.
for name in ['cheer','aww','boo','ooh','laugh']:
 b=np.zeros((int(2.6*SR),2));source=[]
 for v in [x for x in rows if x['id'].startswith(name+'_')]:
  wav=take/(v['id']+'.wav');x=ld(wav);ix=np.flatnonzero(np.abs(x)>.008)
  if len(ix):x=x[max(0,ix[0]-int(.02*SR)):min(len(x),ix[-1]+int(.05*SR))]
  # truncate longer TTS non-lexical laughter to the first natural burst
  x=fade(x[:int(1.95*SR)].copy(),30);x=filt(x,[160,7300],'band');x=x/(rms(x)+1e-10)
  source.append(dict(v,source_wav_sha256=hashlib.sha256(wav.read_bytes()).hexdigest()))
  for j in range(4):
   ratio=rng.uniform(.83,1.2);y=resample(x,max(8,int(len(x)/ratio)));y=filt(y,[180+rng.uniform(0,60),rng.uniform(2700,7200)],'band')
   # spread onset through crowd, with later sparse echo response
   at=int(rng.uniform(.005,.36 if j<3 else .75)*SR);pan=rng.uniform(.08,.92);w=rng.uniform(.35,1.0);delay=int(rng.uniform(.0001,.0008)*SR)
   n=min(len(y),len(b)-at-delay)
   if n>0:
    b[at:at+n,0]+=y[:n]*math.cos(pan*math.pi/2)*w
    b[at+delay:at+delay+n,1]+=y[:n]*math.sin(pan*math.pi/2)*w
 # Stereophonic diffuse reflected room sound, unlike a chorus of voices in one place.
 t=np.arange(int(.6*SR))/SR;ir=np.exp(-t*8)[:,None]*rng.standard_normal((len(t),2));ir/=np.sqrt((ir**2).sum(0));b+=.36*np.column_stack([fftconvolve(b[:,i],ir[:,i])[:len(b)] for i in range(2)])
 if name=='cheer':
  a=ld(ap,2)[:len(b)];b[:len(a)]+=a/(rms(a)+1e-9)*rms(b)*.55
 b*=np.minimum(1,(len(b)-np.arange(len(b)))/(.5*SR))[:,None]
 target=rms(ld(old/('c_'+name+'.mp3'),2));b=gainmatch(b,target)
 pack('c_'+name,b,source,{'cc0_applause':name=='cheer','recipe':'five generated roles x four offset and pitch-varied spatial layers; original random room IR and tail fade'})
# Historical e1-derived sound effect recipe, using authenticated Qwen take3. Peak matches legacy.
source=pathlib.Path.home()/'Code/output/audio-pong-2-voices/takes/3/e1.wav';x=ld(source);energy=np.convolve(np.abs(x),np.ones(900)/900,'same');i=max(4200,int(np.argmax(energy)));y=x[i-3000:i+3000]*np.hanning(6000);y=filt(y,250,'high');y=y/(np.abs(y).max()+1e-9)*.9;y[-300:]*=np.linspace(1,0,300);y*=rms(ld(old/'b_cln.mp3'))/rms(y)
e1={'source_id':'e1','source_take':3,'source_wav_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'text':'Aargh!','license':'Qwen VoiceDesign Apache-2.0 model; original scripted speech','script_reference':'evidence/original-sfx.py lines 98–102'}
def corr(a,b):
 c=correlate(a,b,mode='full',method='fft');i=int(np.argmax(np.abs(c)));lag=i-len(b)+1;return float(c[i]/((np.linalg.norm(a)*np.linalg.norm(b))+1e-12)),lag
pack('b_cln',y,e1,{'historical_transform':'6000 samples around strongest envelope, Hann window, highpass 250Hz, peak .9, end fade 300','legacy_correlation':corr(y,ld(old/'b_cln.mp3'))})
n=int(.09*SR);gr=x[i-n:i+n]*np.hanning(2*n);b=np.zeros(int(1.2*SR));q=0
while q<1.2:
 z=resample(gr,max(8,int(len(gr)/(1.1+.35*np.sin(2*np.pi*q/1.2)))));j=(int(q*SR)%len(b)+np.arange(len(z)))%len(b);np.add.at(b,j,z);q+=.045
b=np.tanh(b*(.12/rms(b)));b=np.concatenate([b,b[:int(.5*SR)]])
pack('scream2',b,e1,{'historical_transform':'0.18s Hann grain, pitch sweeps and wraps every 45ms over period 1.2s, tanh RMS .12, append .5s loop padding','loop_seconds':1.2,'legacy_correlation':corr(b,ld(old/'scream2.mp3'))})
(out/'clearance-manifest.json').write_text(json.dumps(receipt,indent=2));print('DONE',len(receipt['effects']))
