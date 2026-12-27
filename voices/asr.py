# does speech recognition hear the line that was written? prints the ones it does not
import sys,re,os,soundfile as sf,sherpa_onnx as so,difflib
from scipy.signal import resample_poly
H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; sys.path.insert(0,H); from lines import L
d=R+'dl/asr/sherpa-onnx-whisper-base.en/base.en-'; r=so.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=1)
n=lambda s:re.sub(r'[^a-z]','',s.lower()); p,q=int(sys.argv[1]),int(sys.argv[2]); only=sys.argv[3:]
for i,(k,l) in enumerate(L.items()):
    if (k not in only) if only else i%q!=p: continue
    x,sr=sf.read(R+f'wav/v/{k}.wav',dtype='float32'); x=resample_poly(x,2,3).astype('float32'); s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); v=difflib.SequenceMatcher(None,n(l[1]),n(s.result.text)).ratio()
    if v<.8 and len(l[1])>7: print(f'{v:.2f} {k} | {l[1][:90]} | {s.result.text[:90]}')
