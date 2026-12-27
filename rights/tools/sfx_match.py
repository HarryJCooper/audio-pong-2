import numpy as np,subprocess,pathlib,concurrent.futures,json,hashlib,collections,math,sys
from scipy.signal import correlate
A=pathlib.Path.home()/'Code/audio-pong-2-commercial-audit';W=pathlib.Path('/tmp/pong2-audit-work');P=pathlib.Path('/tmp/pb2-commercial-audit/package/public/sounds');J=json.load(open(A/'evidence/raw-register.json'))
# Local NPM asset catalog only, no external music fetched. Compare non-musical gamesound collection; do not fetch or recreate soundtrack.
paths=[p for p in P.rglob('*.mp3') if 'music-jingles' not in str(p)]; targets=[W/'clips'/f'{n}.mp3' for n,r in J.items() if not r['has_dialogue']]
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dec(p):
 try:y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','8000','-t','35','-f','f32le','-'],stderr=subprocess.DEVNULL),dtype='<f4').astype(np.float64);return str(p),y
 except:return str(p),np.zeros(0)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex: assets=dict(ex.map(dec,paths)); target_pcm=dict(ex.map(dec,targets))
print('decoded',len(assets),len(target_pcm),flush=True)
filehash={str(p):h(p) for p in paths}; byhash=collections.defaultdict(list)
for k,v in filehash.items():byhash[v].append(k)
def get_window(x,w,j):
 x=x[j:j+w].copy();x-=x.mean();return x,np.linalg.norm(x)
def best_corr(x,y,norm,w):
 if norm<1e-5 or len(y)<w*.7:return 0,0
 if len(y)<w:y=np.pad(y,(0,w-len(y)))
 c=correlate(y,x,mode='valid',method='fft');cs=np.r_[0,np.cumsum(y)];ss=np.r_[0,np.cumsum(y*y)];a=np.maximum(ss[w:]-ss[:-w]-(cs[w:]-cs[:-w])**2/w,1e-20);valid=a>max(1e-8,float(a.max())*.002)
 if not valid.any():return 0,0
 q=np.zeros(len(c));q[valid]=np.abs(c[valid])/(np.sqrt(a[valid])*norm);j=int(np.argmax(q));return float(q[j]),j
def match(item):
 name,x=item;n=len(x); target_hash=J[pathlib.Path(name).stem]['sha256']; exact=byhash.get(target_hash,[])
 if n<100:return name,{'decoded_samples':n,'exact':exact,'candidates':[]}
 w=min(n,4000);ss=np.r_[0,np.cumsum(x*x)]; energy=ss[w:]-ss[:-w];j=int(np.argmax(energy)); first,norm=get_window(x,w,j);rs=[]
 if norm<1e-5:return name,{'decoded_samples':n,'exact':exact,'candidates':[]}
 for p,y in assets.items():
  score,offset=best_corr(first,y,norm,w);rs.append((score,p,offset-j))
 # Corroborate with additional high-energy windows in separate portions of the full target.
 inds=[]
 if n>=w*1.5:
  for area in np.array_split(np.arange(len(energy)),3):
   if len(area):
    k=int(area[np.argmax(energy[area])]);
    if abs(k-j)>w*.5 and energy[k]>max(energy)*.05:inds.append(k)
 cand=[]
 for score,p,offset in sorted(rs,reverse=True)[:8]:
  scores=[score]; offsets=[offset]; y=assets[p];
  for k in inds:
   s,norm=get_window(x,w,k);v,off=best_corr(s,y,norm,w);scores.append(v);offsets.append(off-k)
  cand.append({'path':str(pathlib.Path(p).relative_to(P)),'source_sha256':filehash[p],'peak_corr':score,'window_scores':scores,'window_offsets':offsets,'median_corr':float(np.median(scores)),'min_corr':min(scores),'offset_span_samples':max(offsets)-min(offsets),'source_samples_8k':len(y),'target_samples_8k':n,'window_samples':w})
 return name,{'decoded_samples':n,'exact':[str(pathlib.Path(p).relative_to(P)) for p in exact],'candidates':cand,'window_start':j,'additional_windows':inds}
results={}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
 for n,r in ex.map(match,target_pcm.items()):
  name=pathlib.Path(n).stem;results[name]=r;print(name,'exact',r['exact'],'best',[(round(x['peak_corr'],3),x['path'],round(x['min_corr'],3),x['offset_span_samples'])for x in r['candidates'][:2]],flush=True)
(A/'evidence/sfx-correlations.json').write_text(json.dumps(results,indent=2))
