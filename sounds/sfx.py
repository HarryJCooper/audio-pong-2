"""Builds every effect, place and tune: free recordings (see credits) plus synthesis. Run: python3 sfx.py [fx] [amb] [mus] [crowd]"""
import subprocess,os,sys,json,glob,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample,fftconvolve
SR=44100; H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; O=R+'wav/s/'; os.makedirs(O,exist_ok=True)
G=R+'dl/npm/game-sound-effects/package/public/sounds/'; SP=R+'dl/sonic-pi/etc/samples/'; M=R+'dl/moodist/public/sounds/'
what=sys.argv[1:] or ['fx','amb','mus','crowd']; rng=np.random.default_rng(5); loops={}
def ld(p,ch=1,ss=None,t=None):
    c=['ffmpeg','-v','error']+(['-ss',str(ss)] if ss else [])+(['-t',str(t)] if t else [])+['-i',p,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-']
    x=np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).astype(float); return x if ch==1 else x.reshape(-1,2)
g=lambda n,**k:ld(G+n+'.mp3',**k); s=lambda n,**k:ld(SP+n+'.flac',**k); m=lambda n,**k:ld(M+n+'.mp3',**k)
def pitch(x,r): return resample(x,max(8,int(len(x)/r)),axis=0)
def filt(x,f,kind,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
def norm(x,p=.9): return x/(np.abs(x).max()+1e-9)*p
def T(d): return np.arange(int(d*SR))/SR
def noise(d): return rng.standard_normal(int(d*SR))
def add(b,x,t,v=1):
    i=int(t*SR); e=min(len(b),i+len(x))
    if e>i: b[i:e]+=x[:e-i]*v
def wadd(b,x,t,v=1): i=int(t*SR)%len(b); np.add.at(b,(i+np.arange(len(x)))%len(b),x*v)
def mix(d,*p): 
    b=np.zeros(int(d*SR))
    for x,t,v in p: add(b,norm(x),t,v)
    return b
def out(n,x,p=.9): x=norm(x,p).copy(); f=min(300,len(x)//4); w=np.linspace(1,0,f); x[-f:]*=w if x.ndim==1 else w[:,None]; sf.write(O+n+'.wav',x,SR)
def loop(n,x,r=.1):
    x=np.tanh(x*(r/np.sqrt((x**2).mean()+1e-12))); P=len(x); loops[n]=P/SR; sf.write(O+n+'.wav',np.concatenate([x,x[:int(.5*SR)]]),SR)
def seam(x,f=1.5): n=int(f*SR); w=np.sqrt(np.linspace(0,1,n)); w=w if x.ndim==1 else w[:,None]; y=x[:-n].copy(); y[:n]=y[:n]*w+x[-n:]*w[::-1]; return y
f0=lambda n:440*2**((n-69)/12)
tri=lambda f,t:2/np.pi*np.arcsin(np.sin(2*np.pi*f*t)); sq=lambda f,t,d=.5:np.where((f*t)%1<d,1.,-1.)
if 'fx' in what:
    # ---- the beep of the ball, one per arena. Same length, same pitch (A4), different stuff. Each starts with a click so ears can place it.
    t=T(.13); env=np.exp(-t*30); f=440; clk=filt(noise(.13),2500,'high')*np.exp(-t*260)*.5
    tone={'sch':np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t),
      'far':sum(a*np.sin(2*np.pi*f*r*t) for r,a in((1,.8),(1.504,.7),(2.7,.4),(4.1,.25))),
      'mau':sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in((1,.5,5),(2.76,.7,15),(5.4,.6,25),(8.9,.3,40))),
      'sla':sq(f,t,.25)*.7,'don':np.tanh(3*np.sin(2*np.pi*f/2*t)+2*np.sin(2*np.pi*f*t))*(.6+.4*np.sign(np.sin(2*np.pi*55*t))),
      'meg':np.sin(2*np.pi*(f*t+1.5*np.exp(-t*50)))+.5*np.sin(2*np.pi*f*2.4*t)*np.exp(-t*60),
      'sis':sum(a*np.sin(2*np.pi*f*r*t+r) for r,a in((.5,.5),(1,1),(1.19,.5),(2,.6),(3.01,.35))),
      'off':np.sin(2*np.pi*(f*.8*t+f*1.8*t**2))+.4*np.sin(4*np.pi*(f*.8*t+f*1.8*t**2)),
      'dir':np.sin(2*np.pi*f*t+3*np.sin(2*np.pi*f*1.41*t)*np.exp(-t*18)),
      'mum':sum(a*np.sin(2*np.pi*f*h*t)*np.exp(-t*k) for h,a,k in((1,1,3),(2,.3,8),(3.93,.5,14),(6.6,.3,28))),
      'emp':sum(np.sin(2*np.pi*f*h*t)/h**.6*np.exp(-t*h*4) for h in range(1,14)),
      'wal':tri(f,t)+.4*tri(f*3,t)*np.exp(-t*60),'end':sq(f,t,.5)*.4+tri(f,t)}
    for k,x in tone.items(): out('b_'+k,norm(x*env*np.minimum(1,t/.0015))+clk)
    out('b_fake',filt(norm(tone['dir']*env),900,'low')+.3*filt(noise(.13),[200,700],'band')*env)       # hollow: a consultant
    t2=T(.3); out('spark',sum(np.sin(2*np.pi*f0(n)*t2)*np.exp(-t2*k)*a for n,k,a in((93,14,1),(100,18,.7),(105,24,.5)))*np.minimum(1,t2/.002))
    t3=T(1.); x=filt(noise(1),[300,2600],'band')*(1+.8*np.sin(2*np.pi*13*t3)); loop('roll',x,.1)
    # ---- the paddle
    sk=filt(noise(.6),[900,2400],'band')*.3+np.sin(2*np.pi*np.cumsum(620+90*np.sin(2*np.pi*11*T(.6))+40*sq(23,T(.6)))/SR)*.5
    loop('squeak',seam(sk*(1+.5*np.sin(2*np.pi*17*T(.6))),.1),.07)
    out('swoosh',g('opengameart/whoosh-4')); out('swoosh2',pitch(g('opengameart/whoosh-2'),1.2))
    wood=norm(g('impact-sounds/impactWood_heavy_001')); plk=norm(g('impact-sounds/impactPlank_medium_001'))
    for i in range(3): out(f'thud{i}',mix(.45,(g(f'impact-sounds/impactPlank_medium_00{i}'),0,1),(pitch(g(f'impact-sounds/impactWood_heavy_00{i}'),.7),0,.7)))
    out('sock',mix(.5,(g('opengameart/squish-3'),0,.8),(g('impact-sounds/impactSoft_heavy_002'),0,.8)))
    out('smash',mix(1.3,(plk,0,1),(pitch(g('sci-fi-sounds/explosionCrunch_002'),1.3),0,.8),(g('impact-sounds/impactPunch_heavy_001'),0,.9),(s('perc_impact2'),0,.4)))
    out('twack',mix(.4,(pitch(g('impact-sounds/impactPlank_medium_003'),1.6),0,1),(pitch(g('impact-sounds/impactWood_medium_001'),1.5),0,.6)))
    out('twacks',mix(.7,(pitch(g('impact-sounds/impactPlank_medium_003'),1.4),0,1),(pitch(g('impact-sounds/impactMetal_medium_001'),1.2),0,.6),(g('opengameart/whip-1'),.02,.6)))
    out('wallk',mix(.4,(g('impact-sounds/impactTin_medium_001'),0,.8),(g('impact-sounds/impactGeneric_light_002'),0,.7)))
    out('bump',mix(.4,(g('impact-sounds/impactSoft_heavy_001'),0,1),(g('rpg-audio/creak1')[:8000],0,.3)))
    # rising: your point. falling: theirs. The same signal as the first game.
    for n,k in(('up',1),('down',-1)):
        x=np.zeros(int(.75*SR))
        for i in range(9): q=T(.2); add(x,(sq(f0(64+k*i*2+(0 if k>0 else 8)),q,.3)*.6+tri(f0(52+k*i*2+(0 if k>0 else 8)),q))*np.exp(-q*13),i*.055)
        out(n,filt(x,6000,'low'))
    # ---- gimmicks
    for i in(1,2,3): out(f'baa{i}',g(f'opengameart/sheep-{i}'))
    out('butter',mix(.9,(g('opengameart/squish-1'),0,1),(pitch(g('opengameart/squish-5'),.7),.1,.7))); out('coin',mix(1.2,(g('digital-audio/threeTone1'),.25,.6),(g('rpg-audio/handleCoins'),0,1),(g('digital-audio/powerUp11'),.35,.6)))
    out('gearup',mix(.8,(g('opengameart/wrench-1'),0,1),(g('impact-sounds/impactMetal_medium_002'),0,.7),(g('digital-audio/phaserUp3'),.03,.35))); out('geardn',mix(.8,(pitch(g('opengameart/wrench-2'),.7),0,1),(pitch(g('impact-sounds/impactMetal_medium_002'),.6),0,.7),(g('digital-audio/phaserDown3'),.03,.35)))
    legs=[g(f'impact-sounds/impactWood_light_00{i}') for i in range(5)]; b=np.zeros(2*SR); q=0
    while q<2: wadd(b,pitch(legs[rng.integers(5)],rng.uniform(1.4,2.2))[:2500],q,rng.uniform(.4,1)); q+=rng.uniform(.02,.05)
    loop('rattle',b+.18*np.resize(norm(g('opengameart/hiss-1')),len(b)),.13); loop('legs',filt(b,1800,'low'),.08)
    t=T(3.2); bell=sum(a*np.sin(2*np.pi*165*r*t+r)*np.exp(-t*q) for r,a,q in((.5,.9,.6),(1,1,1),(1.19,.8,1.3),(1.5,.45,1.7),(2,.9,2),(2.51,.35,3),(3.01,.3,4),(4.1,.22,6),(5.4,.12,9))); out('bell',bell*np.minimum(1,t/.002)+.4*mix(3.2,(g('impact-sounds/impactBell_heavy_000'),0,1)))
    out('whistle',mix(1,(g('opengameart/steam_whistle-1')[:SR],0,.3),(np.sin(2*np.pi*2900*T(.5)+6*np.sin(2*np.pi*38*T(.5))),0,.9))); out('rustle',mix(1.6,(g('opengameart/zipper-1'),0,.8),(g('opengameart/paper-2'),.3,.9),(g('rpg-audio/handleSmallLeather'),.8,.9)))
    out('poof',g('opengameart/pop-3')); out('suits',mix(1,(g('opengameart/pop-1'),0,1),(g('opengameart/pop-2'),.12,1),(g('opengameart/typing-1')[:SR//2],.2,.6)))
    out('trumpet',mix(2.6,*[(g(f'freesound/trumpet-{i}')[:int(2.4*SR)],.02*i,.8) for i in(1,2)])); loop('hooves',seam(m('animals/horse-gallop',ss=4,t=7),1),.1); out('neigh',g('opengameart/horse-1'))
    # goose: two bicycle horns having an argument with a duck
    d=[g(f'freesound/duck-{i}') for i in(1,2,3)]; h=g('opengameart/bicycle_horn-1')[:int(.5*SR)]
    for i in range(3): out(f'honk{i}',mix(.8,(pitch(d[i],.72),0,1),(pitch(h,.8+.12*i),0,.45)))
    out('flap',mix(1.4,(g('opengameart/wing_flap-1'),0,1),(g('opengameart/wing_flap-2'),.5,.9)))
    # trombone: saw through a mouth, sliding down in four sad steps, then one rude one
    b=np.zeros(int(2.2*SR)); 
    for i,(n,d_) in enumerate(((53,.3),(52,.3),(51,.3),(50,1.0))):
        q=T(d_); fr=f0(n)*(1+.012*np.sin(2*np.pi*5.5*q)*(i==3)); ph=np.cumsum(fr)/SR; x=np.tanh(1.5*sum(np.sin(2*np.pi*ph*h_)/h_**.8 for h_ in range(1,14))); x=filt(x,[220,1700],'band')*np.minimum(1,q/.03)*np.minimum(1,(d_-q)/.05); add(b,x,i*.33)
    out('wah',b); q=T(1.1); ph=np.cumsum(f0(34)*(1-.25*q))/SR; x=np.tanh(3*sum(np.sin(2*np.pi*ph*h_)/h_**.6 for h_ in range(1,30)))*np.minimum(1,q/.01)*np.exp(-q*1.6); out('brown',mix(1.6,(x*(1+.3*np.sin(2*np.pi*27*q)),0,1),(s('misc_cineboom')[:int(1.5*SR)],0,.7)))
    q=T(1.6); x=sum(np.sin(2*np.pi*np.cumsum(f0(n)*2**(-1.6*q))/SR) for n in(69,73,76))*np.exp(-q*1.2); out('slowdn',x); out('slowup',x[::-1])
    out('gulp',g('opengameart/drink-1')); out('crate',mix(1,(g('impact-sounds/impactWood_medium_003'),0,1),(g('opengameart/twig_snap-1'),.03,.6),(g('digital-audio/powerUp4'),.08,.5)))
    b=np.zeros(int(1.2*SR)); [wadd(b,sum(np.sin(2*np.pi*f0(n+12)*T(.35)*h_)*np.exp(-T(.35)*(12+5*h_)) for h_ in(1,3.93)),i*.15) for i,n in enumerate((76,79,83,84,83,79,76,72))]; loop('jingle',b,.1)
    out('fury',mix(1.3,(g('digital-audio/powerUp7'),0,.7),(g('freesound/lighter-2'),0,.7),(g('sci-fi-sounds/thrusterFire_001'),.05,.7)))
    out('heart',g('opengameart/heartbeat-1')[:int(1.8*SR)]); out('step',mix(.2,(g('rpg-audio/footstep05'),0,1))); out('stepm',mix(.2,(g('impact-sounds/footstep_wood_002'),0,1)))
    # ---- menus, wall, vent, shop
    for n,a in(('move','interface-sounds/select_002'),('ok','interface-sounds/confirmation_002'),('back','interface-sounds/back_002'),('no','interface-sounds/error_004'),('till','opengameart/cash-1'),('doorb','opengameart/doorbell-1'),('door','rpg-audio/doorOpen_1'),('cat','opengameart/cat-2'),('gavel','freesound/gavel-1'),('drumroll','opengameart/drumroll-1'),('flush','opengameart/toilet_flush-1'),('crash','opengameart/car_crash-1'),('crunch','opengameart/eat-2'),('stamp','rpg-audio/bookClose'),('scream','opengameart/scream-1'),('burp','freesound/burp-2'),('chick','freesound/chicken-2'),('hit0','impact-sounds/impactPunch_heavy_003')): out(n,g(a)[:4*SR])
    out('whoosh1',g('opengameart/whoosh-1')); out('whoosh5',g('opengameart/whoosh-5'))
    for i in range(3): out(f'brick{i}',mix(.8,(g(f'impact-sounds/impactMining_00{i}'),0,1),(pitch(g(f'opengameart/ground_slam-{i+1}'),1.6)[:SR//2],.02,.5)))
    for i,n in enumerate((60,64,67,72,76)): q=T(1.1); out(f'note{i}',sum(a*np.sin(2*np.pi*f0(n)*h_*q)*np.exp(-q*k) for h_,a,k in((1,1,3),(3.99,.3,8),(9.2,.1,20)))*np.minimum(1,q/.002))
    q=T(2.); loop('hum',np.tanh(2*sum(np.sin(2*np.pi*110*h_*q)/h_ for h_ in(1,2,3,5)))*(.7+.3*np.sin(2*np.pi*8*q))+.4*filt(noise(2),[800,2500],'band')*(1+np.sin(2*np.pi*8*q)),.12)
    for n,j in(('jwin','jingles_SAX07'),('jlose','jingles_SAX05'),('jtro','jingles_PIZZI10'),('jin','jingles_HIT11'),('jins','jingles_PIZZI03'),('jshop','jingles_STEEL07')): out(n,g('music-jingles/'+j,ch=2))
    # the emperor, as a ball
    if os.path.exists(R+'wav/v/e1.wav'):
        x=ld(R+'wav/v/e1.wav'); e=np.convolve(np.abs(x),np.ones(900)/900,'same'); i=max(4200,int(np.argmax(e))); y=x[max(0,i-3000):i+3000]*np.hanning(6000 if i>=3000 else 3000+i); out('b_cln',filt(y,250,'high'))
        n=int(.09*SR); gr=x[i-n:i+n]*np.hanning(2*n); b=np.zeros(int(1.2*SR)); q=0
        while q<1.2: wadd(b,pitch(gr,1.1+.35*np.sin(2*np.pi*q/1.2)),q); q+=.045
        loop('scream2',b,.12)
if 'amb' in what:
    A=lambda n,ss=10,t=14:seam(m(n,ch=2,ss=ss,t=t),2); N=lambda x:x/(x.std()+1e-9)
    def bed(n,r,*p): L_=min(len(x) for x,_ in p); loop(n,sum(N(x[:L_])*v for x,v in p),r)
    wd=A('nature/wind-in-trees')
    bed('a_far',.05,(A('animals/cows',5),.6),(A('animals/chickens',8),.5),(wd,.7)); bed('a_mau',.05,(A('places/cafe',12),1),(A('things/boiling-water',5),.25)); 
    ar=N(A('places/crowded-bar',6)).copy()
    for i in range(22):
        x=norm(filt(pitch(g('digital-audio/'+['laser3','powerUp4','zap1','pepSound3','twoTone1','phaserUp4','highUp'][i%7]),rng.uniform(.8,1.2)),2500,'low'))*.7; p=rng.uniform(.1,.9); j=(rng.integers(len(ar))+np.arange(len(x)))%len(ar); ar[j]+=np.c_[x*(1-p),x*p]
    loop('a_sla',ar,.055); bed('a_don',.045,(A('places/construction-site',10),.7),(A('things/tuning-radio',10),.4)); bed('a_meg',.05,(A('nature/droplets',5),1),(A('transport/submarine',5),.6)); bed('a_sis',.05,(A('places/church',10),1),(A('nature/howling-wind',10),.3))
    bed('a_off',.045,(A('rain/rain-on-umbrella',10),.6),(A('urban/traffic',10),.7)); bed('a_dir',.04,(A('places/office',10),.7),(A('places/laboratory',10),.7)); bed('a_mum',.045,(A('rain/rain-on-window',10),.8),(A('things/clock',5),.6)); bed('a_emp',.05,(A('nature/campfire',30),.5),(A('urban/crowd',20),.7)); bed('a_cln',.06,(A('urban/crowd',10),1),(A('urban/fireworks',10),.5))
    bed('a_wal',.04,(A('places/construction-site',30),1),(wd,.3)); bed('a_vent',.06,(A('transport/airplane',10),1),(A('things/ceiling-fan',5),.5)); bed('a_end',.045,(A('places/subway-station',10),1),(wd,.2)); bed('a_shop',.045,(A('things/clock',5),.7),(A('animals/cat-purring',5),.6)); bed('a_sch',.035,(A('animals/birds',10),.6),(wd,.6))
if 'mus' in what:
    from concurrent.futures import ThreadPoolExecutor
    # one tune, bounced back and forth like a ball, wearing a different hat in every arena. Numbers are steps of a scale; None is a rest.
    TUNE=[0,4,0,4,2,None,1,None, 0,4,0,4,5,None,4,None, 7,4,7,4,5,3,2,None, 1,3,1,-1,0,None,None,None]
    BASS=[0,0,3,3,4,4,1,0]; MAJ=(0,2,4,5,7,9,11); MIN=(0,2,3,5,7,8,11); DOR=(0,2,3,5,7,9,10); LYD=(0,2,4,6,7,9,11); PHR=(0,1,4,5,7,8,10)
    def ins(k,n,d):
        q=T(max(.05,d)); fr=f0(n); a=np.minimum(1,q/.004); r=np.minimum(1,(d-q)/.03).clip(0)
        if k=='sq': return sq(fr,q,.25)*np.exp(-q*5)*a*r*.5
        if k=='tuba': return np.tanh(1.6*sum(np.sin(2*np.pi*fr*h_*q)/h_**1.3 for h_ in range(1,7)))*np.minimum(1,q/.02)*np.exp(-q*3)*r
        if k=='box': return sum(v*np.sin(2*np.pi*fr*h_*T(1.2))*np.exp(-T(1.2)*w) for h_,v,w in((1,1,3.5),(2,.25,5),(3.93,.3,9)))
        if k=='harp': Q=T(.7); return sum(np.sin(2*np.pi*fr*h_*Q)/h_**.7*np.exp(-Q*(2+h_*1.6)) for h_ in range(1,16))*.5
        if k=='org': return sum(np.sin(2*np.pi*fr*h_*q)*v for h_,v in((.5,.5),(1,1),(2,.7),(3,.35),(4,.3)))*a*r*.4
        if k=='acc': return sum(sq(fr*x,q,.4) for x in(.994,1.006))*filt_a(q)*a*r*.25
        if k=='gtr': return np.tanh(4*sum(np.sin(2*np.pi*fr*h_*x*q)/h_ for h_ in range(1,8) for x in(1,1.498)))*np.exp(-q*4)*a*r*.45
        if k=='slime': return np.sin(2*np.pi*fr*q+4*np.sin(2*np.pi*fr*.5*q)*np.exp(-q*9))*np.exp(-q*5)*a*r
        if k=='brass': return np.tanh(2*sum(np.sin(2*np.pi*fr*h_*q)/h_**.75 for h_ in range(1,12))*np.minimum(1,q/.03))*r*np.exp(-q*1.5)*.6
        if k=='pno': Q=T(1.0); return sum(np.sin(2*np.pi*fr*h_*Q*(1+.0004*h_*h_))/h_**1.2*np.exp(-Q*(3+h_)) for h_ in range(1,9))*.7
    filt_a=lambda q:.8+.2*np.sin(2*np.pi*6*q)
    dr=lambda n:norm(s(n)[:int(.5*SR)])
    K,SN,HH,CB=dr('bd_haus'),dr('sn_dolf'),dr('hat_snap'),dr('drum_cowbell')
    def song(name,bpm,sc,root,lead,bs,kit,oomp=0,swing=0,octv=0,extra=None):
        st=60/bpm/2; Ln=int(64*st*SR); L_=np.zeros(Ln); Rr=np.zeros(Ln); nt=lambda d:root+12*(d//7)+sc[d%7]
        def put(x,i,v,pan=.5): tt=i*st+(swing*st if i%2 else 0); wadd(L_,x,tt,v*np.cos(pan*np.pi/2)); wadd(Rr,x,tt,v*np.sin(pan*np.pi/2))
        for rep in(0,1):
            for i,d in enumerate(TUNE):
                if d is None: continue
                put(ins(lead,nt(d)+12+octv*(rep),st*(1.8 if i+1<32 and TUNE[i+1] is None else .9)),rep*32+i,.5,.25 if i%2 else .75)
            for b_ in range(8):
                r=BASS[b_]
                for j in range(4):
                    k=rep*32+b_*4+j
                    if oomp: put(ins(bs,nt(r if j==0 else r+(4 if j==2 else 0))-24,st*.8),k,.8) if j%2==0 else [put(ins('acc' if oomp==2 else lead,nt(r+z),st*.4),k,.16,.5) for z in(0,2,4)]
                    else: put(ins(bs,nt(r)-24+(12 if j==3 else 0),st*.85),k,.7)
        for i in range(64):
            for smp,pat,v,pn in kit:
                if pat[i%len(pat)]!='.': put(smp,i,v*(1 if pat[i%len(pat)]=='X' else .5),pn)
        if extra: extra(put,nt)
        loop(name,np.c_[L_,Rr],.12)
    A_=(K,'X...x...',.7,.5); B_=(SN,'..X...X.',.35,.5); C_=(HH,'xxXx',.22,.65); chk=norm(g('freesound/chicken-2'))[:SR//2]; moo=norm(g('opengameart/cow-1')); cup=norm(g('freesound/porcelain-2')); anv=norm(g('opengameart/hammer-2')); squ=norm(g('opengameart/squish-2')); typ=norm(g('opengameart/typewriter-4'))[:SR//4]; sir=norm(g('opengameart/bell-2'))[:SR]
    song('u_menu',138,MAJ,60,'sq','tuba',[A_,B_,C_,(CB,'....x..x',.2,.3)],1)
    song('u_far',150,MAJ,55,'acc','tuba',[A_,(SN,'.x.x.x.x',.3,.5),(chk,'......x.........',.4,.7)],2,0,0,lambda p,n:[p(moo,30,.5,.2)])
    song('u_mau',112,LYD,60,'pno','tuba',[(dr('drum_cymbal_soft'),'X..x.X.x',.25,.6),(cup,'...x....',.35,.3)],1,.33)
    song('u_sla',160,MIN,57,'sq','sq',[A_,B_,C_],0,0,12)
    song('u_don',126,DOR,52,'gtr','gtr',[(K,'X..xX...',.8,.5),(SN,'..X...X.',.5,.5),(anv,'......X.',.4,.7)])
    song('u_meg',96,PHR,50,'slime','tuba',[(squ,'x...x..x',.5,.3),(dr('tabla_te1'),'..x..xx.',.5,.7),(K,'X.......',.7,.5)],1,.2)
    song('u_sis',104,MIN,55,'org','org',[(sir,'X...............',.3,.4),(K,'X...X...',.5,.5),(SN,'..x...x.',.2,.5)],0,0,12)
    song('u_off',132,MIN,53,'brass','tuba',[(dr('drum_snare_soft'),'XxxxXxx.',.45,.5),(K,'X...X...',.6,.5)],1)
    song('u_dir',88,LYD,58,'box','slime',[(typ,'x.xx..x.',.25,.7),(dr('elec_tick'),'x.x.x.x.',.2,.3)],0)
    song('u_mum',84,MIN,64,'box','box',[(norm(g('opengameart/clock_tick-3'))[:SR//4],'x.x.',.3,.6)],0)
    song('u_emp',108,MAJ,58,'harp','brass',[(dr('drum_heavy_kick'),'X.....x.',.8,.5),(dr('drum_snare_hard'),'....X.xx',.35,.5)],1)
    song('u_cln',168,MAJ,60,'brass','gtr',[A_,B_,(dr('drum_splash_hard'),'X...............................',.4,.6),(CB,'x.x.x.x.',.2,.3)],2,0,0)
    song('u_shop',100,MAJ,62,'pno','tuba',[(dr('elec_wood'),'..x...x.',.3,.6)],1,.33)
if 'crowd' in what:
    vs=[]; os.environ.setdefault('X','1')
    import onnxruntime as ort; from kokoro_onnx import Kokoro
    k=Kokoro.from_session(ort.InferenceSession(R+'dl/kokoro/kokoro-v1.0.onnx',providers=['CPUExecutionProvider']),R+'dl/kokoro/voices-v1.0.bin')
    names=[v for v in k.get_voices() if v[:2] in('af','am','bf','bm')]
    for n,txts,sp in(('cheer',["Yeeeah!","Wahey!","Hooray!","Yes!","Get in!","Come on!"],1),('aww',["Awwww!","Ohhhh no!","Oooooh!","Awww!"],.8),('boo',["Boooo!","Booooo!","Rubbish!"],.8),('ooh',["Oooooh!","Ooooh!"],.9),('laugh',["Ha ha ha ha ha!","Ha ha ha!","Hee hee hee!","Oh ho ho ho!"],1.05)):
        b=np.zeros((int(2.6*SR),2)); vv=[names[i%len(names)] for i in rng.permutation(len(names))[:13]]
        for v in vv:
            x,_=k.create(txts[rng.integers(len(txts))],voice=v,speed=sp*rng.uniform(.9,1.15),lang='en-gb'); x=resample(np.asarray(x,float),int(len(x)*SR/24000)); x=np.trim_zeros(np.where(np.abs(x)<.004,0,x))
            for c in range(3): y=pitch(x,rng.uniform(.8,1.3)); p=rng.uniform(.05,.95); at=int(rng.uniform(0,.35)*SR); e=min(len(b),at+len(y)); b[at:e]+=np.c_[y*(1-p),y*p][:e-at]*rng.uniform(.4,1)
        ir=np.exp(-T(.6)*8)[:,None]*rng.standard_normal((int(.6*SR),2)); ir/=np.sqrt((ir**2).sum(0)); b=b+.5*np.c_[fftconvolve(b[:,0],ir[:,0])[:len(b)],fftconvolve(b[:,1],ir[:,1])[:len(b)]]
        if n=='cheer': ap=g('opengameart/applause-1',ch=2)[:len(b)]; b[:len(ap)]+=ap/ap.std()*b.std()*.6
        b*=np.minimum(1,(len(b)-np.arange(len(b)))/(.5*SR))[:,None]; out('c_'+n,b)
json.dump(loops,open(R+f'wav/loops_{"_".join(what)}.json','w')); print('ok',what,len(loops))
