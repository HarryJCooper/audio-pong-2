import pathlib,json,hashlib,subprocess,numpy as np,concurrent.futures,csv,collections
from scipy.signal import correlate,resample_poly
from scipy.io import wavfile
from math import gcd
A=pathlib.Path.home()/'Code/audio-pong-2-commercial-audit';W=pathlib.Path('/tmp/pong2-audit-work'); V=pathlib.Path.home()/'Code/output/audio-pong-2-voices'; T=json.load(open(A/'evidence/lines.json')); raw=json.load(open(A/'evidence/raw-register.json')); hashfile=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();
by={x['id']:x for x in T}; assert len(by)==len(T)==595; assert set(by)=={x for x,r in raw.items() if r['has_dialogue']}
def ff(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','8000','-f','f32le','-']),dtype='<f4').astype(np.float64)
def wav(p):
 rate,x=wavfile.read(p); x=x.astype(float)/(2**15 if x.dtype==np.int16 else 1.);x=x.mean(axis=1) if x.ndim>1 else x
 if rate!=8000:g=gcd(rate,8000);x=resample_poly(x,8000//g,rate//g)
 return x
def windows(x):
 # Choose high-energy windows from up to three disjoint time sections. Multiple consistent alignment offsets establish provenance.
 w=min(4000,max(600,len(x)//4));ss=np.r_[0,np.cumsum(x*x)];e=ss[w:]-ss[:-w];inds=[]
 for pick in np.array_split(np.arange(max(0,len(e))),3):
  if len(pick):
   j=pick[np.argmax(e[pick])];
   if e[j]>.0001:inds.append(int(j))
 return w,sorted(set(inds)),e
def compare(x,y,w,inds):
 if len(y)<w:return {'median_score':0,'minimum_score':0,'offset_span_samples':None,'window_scores':[],'window_offsets':[]}
 cs=np.r_[0,np.cumsum(y)];ss=np.r_[0,np.cumsum(y*y)];variance=np.maximum(ss[w:]-ss[:-w]-(cs[w:]-cs[:-w])**2/w,1e-20); valid=variance>max(1e-8,float(variance.max())*.001)
 if not valid.any():return {'median_score':0,'minimum_score':0,'offset_span_samples':None,'window_scores':[],'window_offsets':[]}
 scores=[]; offsets=[]
 for j in inds:
  sample=x[j:j+w]; sample=sample-sample.mean(); n=np.linalg.norm(sample)
  if n<.0001:continue
  c=correlate(y,sample,mode='valid',method='fft'); c[~valid]=0; corr=np.abs(c)/(np.sqrt(variance)*n); k=int(np.argmax(corr)); scores.append(float(corr[k])); offsets.append(k-j)
 return dict(median_score=float(np.median(scores)) if scores else 0,minimum_score=min(scores) if scores else 0,offset_span_samples=max(offsets)-min(offsets) if offsets else None,window_scores=scores,window_offsets=offsets)
def match(n):
 x=ff(W/'clips'/f'{n}.mp3'); w,inds,e=windows(x); results=[]
 for take in (1,2,3):
  p=V/'takes'/str(take)/f'{n}.wav'; assert p.is_file(),p
  y=wav(p); compare_results=compare(x,y,w,inds)
  compare_results.update({'take':take,'source_file':str(p.relative_to(V)),'source_sha256':hashfile(p),'source_samples_8k':len(y)})
  results.append(compare_results)
 best=max(results,key=lambda x:x['median_score']); item=by[n];
 return n,{'speaker_match':item['speaker']==raw[n]['speaker'],'text_match':item['text']==raw[n]['spoken_text'],'source_prompt':item['instruct'],'target_samples_8k':len(x),'w':w,'windows':inds,'best':best,'all':results}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex: matches=dict(ex.map(match,by))
(A/'evidence/voice-correlations.json').write_text(json.dumps(matches,indent=2)); allbest=[x['best'] for x in matches.values()];
for cutoff in (.92,.85,.75,.5): print(cutoff,sum(a['minimum_score']>=cutoff and (a['offset_span_samples'] or 0)<=80 for a in allbest),sum(a['median_score']>=cutoff for a in allbest))
for n,x in sorted(matches.items(),key=lambda kv:kv[1]['best']['median_score'])[:20]:print(n,x['best']['median_score'],x['best']['minimum_score'],x['best']['offset_span_samples'])
print('text speaker checks',sum(x['text_match'] for x in matches.values()),sum(x['speaker_match'] for x in matches.values()));
