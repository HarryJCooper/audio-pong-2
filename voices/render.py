"""Speaks every line in lines.json with the voice model episode 2 uses. Safe to stop and run again.
usage: render.py <number of takes> [ids...]"""
import sys,os,json,pathlib,time,zipfile,numpy as np,mlx.core as mx
from scipy.io.wavfile import write
from mlx_audio.tts.utils import load_model
root=pathlib.Path(__file__).resolve().parent; items=json.loads((root/'lines.json').read_text())
n=int(sys.argv[1]); only=set(sys.argv[2:]); items=[x for x in items if not only or x['id'] in only]
m=load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit'); bad=[]
for take in range(1,n+1):
    out=root/'takes'/str(take); out.mkdir(parents=True,exist_ok=True)
    todo=[x for x in items if not (out/(x['id']+'.wav')).exists()]
    todo.sort(key=lambda x:(x['speaker'],len(x['text'])))
    for i in range(0,len(todo),8):
        b=todo[i:i+8]; t=time.time(); mx.random.seed(4000*take+i)
        try:
            for r in m.batch_generate(texts=[x['text'] for x in b],instructs=[x['instruct'] for x in b],lang_code='english',stream=False,temperature=.65,max_tokens=512):
                k=b[r.sequence_idx]['id']; a=np.asarray(r.audio,dtype=np.float32).reshape(-1); peak=float(np.max(np.abs(a))) if len(a) else 0
                if not np.isfinite(a).all() or peak<.003 or len(a)/r.sample_rate<.2: bad.append((take,k)); print('BAD',take,k,flush=True); continue
                rms=float(np.sqrt(np.mean(a*a))); a=np.clip(a*min(.82/peak,.105/max(rms,1e-5)),-.9,.9)
                tmp=out/(k+'.tmp'); write(tmp,r.sample_rate,(a*32767).astype(np.int16)); os.replace(tmp,out/(k+'.wav'))
        except Exception as e: print('FAIL',take,[x['id'] for x in b],repr(e),flush=True)
        print('take',take,min(i+8,len(todo)),'/',len(todo),round(time.time()-t,1),'s',flush=True)
    with zipfile.ZipFile(root/f'take{take}.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(out.glob('*.wav')): z.write(f,f.name)
    print('ZIPPED',take,len(list(out.glob('*.wav'))),flush=True)
print('ALL DONE bad:',bad,flush=True)
