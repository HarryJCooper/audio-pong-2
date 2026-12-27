import os,pathlib,json,time,numpy as np,mlx.core as mx
from scipy.io.wavfile import write
from mlx_audio.tts.utils import load_model
p=pathlib.Path('/tmp/pong2-clearance-crowd');d=p/'takes'
styles=[
'A bright British woman in her twenties, lively clear high-mid voice with a Bristol-area accent, a spontaneous enthusiastic sports spectator; no resemblance to a specific person.',
'A deep British male voice in his fifties, gravelly and warm, broad northern accent, a spectator in a small sports crowd; no resemblance to a specific person.',
'A British woman in her forties, husky alto register, expressive and dry, a spectator caught up in the match; no resemblance to a specific person.',
'A younger British adult man, energetic light tenor, animated and slightly breathless, an excited spectator; no resemblance to a specific person.',
'A mellow older British woman with a low mid-register and rounded vowels, naturally expressive, reacting to a game; no resemblance to a specific person.'
]
words={'cheer':['Wahey!','Get in!','Hooray!','Come on!','Yes!'],'aww':['Aww!','Oh, no!','Ohhh!','Nooo!','Awww!'],'boo':['Boo!','Boooo!','Rubbish!','Boo!','Boooo!'],'ooh':['Ooh!','Oooh!','Ooooooh!','Whoa!','Ooh!'],'laugh':['Ha ha ha!','Heh heh heh!','Ha ha ha ha!','Aha ha ha!','Oh ho ho!']}
intent={'cheer':'Genuine joyful burst of cheering at a sporting win, quick energetic reaction.','aww':'A disappointed sympathetic crowd groan, a natural drawn out falling vowel.','boo':'A brief disapproving boo from a sports spectator, no threat.','ooh':'A surprised gasp rising in anticipation, one short expressive reaction.','laugh':'A genuine spontaneous short laugh, not a spoken or robotic recitation.'}
rows=[]
for k,ts in words.items():
 for i,t in enumerate(ts):rows.append({'id':k+'_'+str(i),'text':t,'role':i,'instruct':styles[i]+' '+intent[k]+' Keep it short, natural, expressive, under two seconds. Perform only the written reaction, without added words.'})
(p/'manifest.json').write_text(json.dumps(rows,indent=2));m=load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit')
for i in range(0,len(rows),5):
 b=rows[i:i+5];mx.random.seed(8892+i);t=time.time()
 for r in m.batch_generate(texts=[x['text'] for x in b],instructs=[x['instruct'] for x in b],lang_code='english',stream=False,temperature=.8,max_tokens=100):
  k=b[r.sequence_idx]['id'];a=np.asarray(r.audio,dtype=np.float32).reshape(-1);pk=float(np.max(np.abs(a)));rms=np.sqrt(np.mean(a*a));assert np.isfinite(a).all() and pk>.003 and len(a)>1000
  a*=min(.82/pk,.105/max(float(rms),1e-6));write(d/(k+'.wav'),r.sample_rate,(a*32767).astype(np.int16));print('OK',k,len(a)/r.sample_rate,flush=True)
 print('BATCH',round(time.time()-t,1),flush=True)
