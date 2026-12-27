"""Turns the chosen takes into wav/v: trims, adds the character's effect, evens the loudness. usage: finish.py [ids]"""
import sys,os,json,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from fractions import Fraction
H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; sys.path.insert(0,H); from lines import V,L
T=R+'wav/takes/'; P=json.load(open(T+'pick.json')); only=sys.argv[1:]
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
def tight(x,keep=.32):
    # shortens long silences inside a line
    w=240; m=np.array([np.abs(x[i:i+w]).max() for i in range(0,len(x),w)])<.018; o=[]; i=0
    while i<len(m):
        j=i
        while j<len(m) and m[j]==m[i]: j+=1
        a=x[i*w:j*w]; k=int(keep*SR)
        if m[i] and len(a)>k: h=k//2; r=np.linspace(0,1,120); b=np.r_[a[:h],a[-h:]]; b[h-120:h]*=r[::-1]; b[h:h+120]*=r; a=b
        o.append(a); i=j
    return np.concatenate(o)
def tempo(x,q):
    # speeds a line up without changing its pitch
    y=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'rubberband=tempo={q}:formant=preserved' if RB else f'atempo={q}','-f','f32le','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True).stdout
    return np.frombuffer(y,'f4').astype(float)
RB='rubberband' in subprocess.run(['ffmpeg','-v','quiet','-filters'],capture_output=True,text=True).stdout
for id,l in L.items():
    if (only and id not in only) or id not in P: continue
    p,f=V[l[0]]; r=2**(p/12); x,sr=sf.read(f'{T}{P[id]}/{id}.wav')
    if p: fr=Fraction(1/r).limit_denominator(60); x=resample_poly(x,fr.numerator,fr.denominator)
    x=f_(np.asarray(x,float),60,'high'); e=np.where(np.abs(x)>.012)[0]; x=x[max(0,e[0]-300):e[-1]+1500]
    x=tight(x); q=min(1.18*r**-1,len(x)/SR/(len(l[1])/13.5+.35))
    if q>1.03: x=tempo(x,round(q,3))
    x=fx(x,f); a=np.abs(x); act=x[a>.02]; x=x*(.14/np.sqrt((act**2).mean())); x=np.tanh(x*1.15)/1.15
    x[-500:]*=np.linspace(1,0,500); sf.write(f'{out}/{id}.wav',np.clip(x,-.98,.98),SR)
print('done')
