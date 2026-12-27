import sys,os,numpy as np,soundfile as sf
H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; sys.path.insert(0,H+'/../voices')
from lines import V,L
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from fractions import Fraction
import onnxruntime as ort
from kokoro_onnx import Kokoro
part,n=int(sys.argv[1]),int(sys.argv[2]); only=sys.argv[3:]
so=ort.SessionOptions(); so.intra_op_num_threads=1
K=R+'dl/kokoro/'
k=Kokoro.from_session(ort.InferenceSession(K+'kokoro-v1.0.onnx',so,providers=['CPUExecutionProvider']),K+'voices-v1.0.bin')
out=R+'wav/v'; os.makedirs(out,exist_ok=True); SR=24000; rng=np.random.default_rng(3)
def f_(x,f,kind,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x)
def verb(x,d,g,lp):
    t=np.arange(int(d*SR))/SR; ir=f_(rng.standard_normal(len(t))*np.exp(-5*t/d),lp,'low'); ir/=np.sqrt((ir**2).sum()); y=fftconvolve(np.r_[x,np.zeros(int(d*.7*SR))],ir)[:len(x)+int(d*.7*SR)]*g; y[:len(x)]+=x; return y
def comb(x,ds): 
    y=x.copy()
    for d,g in ds: i=int(d*SR); y[i:]+=g*x[:-i]
    return y
def fx(x,f):
    if f=='radio': y=np.tanh(f_(x,[330,3400],'band',4)*5)/2.2; return y+f_(rng.standard_normal(len(y)),[900,4000],'band')*.006
    if f=='box': return verb(f_(np.tanh(x*2)/1.6,[170,6500],'band'),.18,.35,5000)
    if f=='wood': y=comb(x,((.0021,.55),(.0043,-.35),(.0068,.25))); return y+.5*f_(y,[380,700],'band')
    if f=='hall': return verb(x,.8,.26,3800)
    if f=='mask': return comb(f_(x,4200,'low'),((.006,.4),(.011,-.2)))
    if f=='bug': return comb(x,((.013,.25),(.021,.15)))+.12*f_(x*np.sign(np.sin(2*np.pi*31*np.arange(len(x))/SR)),[900,5000],'band')
    return x
for i,(id,l) in enumerate(L.items()):
    if only:
        if id not in only: continue
    elif i%n!=part or os.path.exists(f'{out}/{id}.wav'): continue
    v,s,p,f=V[l[0]]; r=2**(p/12)
    x,sr=k.create(l[1],voice=v,speed=s/r,lang='en-us' if v[0]=='a' else 'en-gb')
    if p: fr=Fraction(1/r).limit_denominator(60); x=resample_poly(x,fr.numerator,fr.denominator)
    x=np.asarray(x,float); e=np.where(np.abs(x)>.008)[0]; x=x[max(0,e[0]-300):e[-1]+1500]
    x=fx(x,f); a=np.abs(x); act=x[a>.02]; x=x*(.14/np.sqrt((act**2).mean())); x=np.tanh(x*1.15)/1.15
    x[-500:]*=np.linspace(1,0,500); sf.write(f'{out}/{id}.wav',np.clip(x,-.98,.98),SR)
print('done',part)
