import json,pathlib,subprocess,numpy as np,concurrent.futures
A=pathlib.Path.home()/'Code/audio-pong-2-commercial-audit'; W=pathlib.Path('/tmp/pong2-audit-work'); P=pathlib.Path('/tmp/pb2-commercial-audit/package/public/sounds'); R=json.load(open(A/'evidence/sfx-correlations.json'))
def pcm(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','8000','-t','35','-f','f32le','-']),dtype='<f4').astype(float)
def verify(n):
 r=R[n];x=pcm(W/'clips'/f'{n}.mp3');ret=[]
 for c in r['candidates'][:3]:
  if c['peak_corr']<.75:continue
  y=pcm(P/c['path']);d=c['window_offsets'][0];a=max(0,-d);b=min(len(x),len(y)-d)
  if b-a<100:continue
  xx=x[a:b]; yy=y[a+d:b+d]; frac=float(np.sum(xx*xx)/max(np.sum(x*x),1e-20)); corr=float(abs(np.corrcoef(xx,yy)[0,1]))
  gain=float(np.dot(xx,yy)/np.dot(yy,yy));err=float(np.sqrt(np.sum((xx-gain*yy)**2)/max(np.sum(xx*xx),1e-20)))
  ret.append({'path':c['path'],'peak':c['peak_corr'],'aligned_corr':corr,'target_energy_covered':frac,'aligned_samples':b-a,'target_samples':len(x),'source_samples':len(y),'gain':gain,'fit_residual_relative':err,'source_hash':c['source_sha256'],'offset':d})
 return n,ret
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex: checked=dict(ex.map(verify,R))
(A/'evidence/sfx-aligned-matches.json').write_text(json.dumps(checked,indent=2))
for n,c in checked.items():
 if c:print(n,[(q['path'],round(q['peak'],3),round(q['aligned_corr'],3),round(q['target_energy_covered'],3))for q in c[:1]])
