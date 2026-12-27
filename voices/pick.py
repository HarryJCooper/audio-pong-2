"""Chooses the best take of each line: right words first, then the voice closest to that speaker's usual one.
usage: pick.py score <part> <n> | pick.py choose"""
import sys,os,re,json,glob,difflib,numpy as np,soundfile as sf
from scipy.signal import resample_poly
H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; sys.path.insert(0,H); from lines import L
T=R+'wav/takes/'
U='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); X='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def w_(m):
    v=int(m[0]); return ' '.join(U[int(c)] for c in m[0]) if v>999 else ((U[v//100]+' hundred and ') if v>99 else '')+(U[v%100] if v%100<20 else X[v%100//10]+(' '+U[v%10] if v%10 else ''))
def n(s):
    s=re.sub(r'[\[(].*?[\])]','',s.lower()); return re.sub(r'[^a-z]','',re.sub(r'\d+',w_,s))
def files(): return sorted(f for f in glob.glob(T+'*/*.wav') if os.path.basename(f)[:-4] in L)
if sys.argv[1]=='score':
    import sherpa_onnx as so
    p,q=int(sys.argv[2]),int(sys.argv[3]); d=R+'dl/asr/sherpa-onnx-whisper-base.en/base.en-'
    r=so.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=1)
    e=so.SpeakerEmbeddingExtractor(so.SpeakerEmbeddingExtractorConfig(model=R+'dl/spk/spk.onnx',num_threads=1)); out={}
    done={}; [done.update(json.load(open(f))) for f in glob.glob(T+'score*.json')]
    for f in files()[p::q]:
        key=f[len(T):-4]
        if key in done: continue
        k=os.path.basename(f)[:-4]; x,sr=sf.read(f,dtype='float32'); y=resample_poly(x,2,3).astype('float32')
        s=r.create_stream(); s.accept_waveform(16000,np.r_[y,np.zeros(8000,'float32')]); r.decode_stream(s); h=s.result.text
        s=e.create_stream(); s.accept_waveform(16000,np.tile(y,max(1,int(np.ceil(24000/len(y)))))); s.input_finished(); v=np.array(e.compute(s))
        a=np.where(np.abs(x)>.02)[0]; dur=(a[-1]-a[0])/sr if len(a) else 0
        out[key]=dict(r=difflib.SequenceMatcher(None,n(L[k][1]),n(h)).ratio(),h=h,d=dur,v=[round(float(z),4) for z in v/np.linalg.norm(v)])
    json.dump(out,open(T+f'score{os.getpid()}.json','w'))
else:
    D={}; [D.update(json.load(open(f))) for f in glob.glob(T+'score*.json')]
    for key,x in D.items(): x['r']=difflib.SequenceMatcher(None,n(L[key.split('/')[1]][1]),n(x['h'])).ratio()
    by={}
    for key,x in D.items(): t,k=key.split('/'); by.setdefault(L[k][0],{}).setdefault(k,[]).append((t,x))
    pick,redo={},{}; LM=lambda w: 25 if w!="esc" else 8
    for w,ls in by.items():
        allv=np.array([x['v'] for k,c in ls.items() for _,x in c if len(L[k][1])>LM(w)]); c=allv.mean(0)
        for _ in range(4): s=allv@c; c=allv[s>=np.median(s)].mean(0); c/=np.linalg.norm(c)
        rate=np.median([len(L[k][1])/max(x['d'],.1) for k,cs in ls.items() for _,x in cs if len(L[k][1])>LM(w)]); ss=[]
        for k,cs in ls.items():
            def sc(x):
                exp=len(L[k][1])/rate+.25; long=max(0,x['d']/exp-.95)
                return min(x['r'],.95)*2+float(np.dot(x['v'],c))-.6*long
            t,x=max(cs,key=lambda a:sc(a[1])); sim=float(np.dot(x['v'],c)); pick[k]=t; ss.append(sim)
            if (x['r']<.8 and len(L[k][1])>14) or x['r']<.5 or sim<.3 or x['d']>2.2*(len(L[k][1])/rate+.4): redo[k]=(w,round(x['r'],2),round(sim,2),round(x['d'],1),L[k][1][:70],x['h'][:70])
        print(w,len(ls),'rate %.1f'%rate,'likeness median %.2f low %.2f'%(np.median(ss),min(ss)))
    if os.path.exists(H+'/picks.json'): pick.update(json.load(open(H+'/picks.json')))
    json.dump(pick,open(T+'pick.json','w')); json.dump(redo,open(T+'redo.json','w'),indent=0)
    print(len(redo),'to redo'); [print(k,*v,sep=' | ') for k,v in redo.items()]
    print('missing',[k for k in L if k not in pick])
