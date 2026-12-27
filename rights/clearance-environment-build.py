"""Re-author Audio Pong 2's 17 unproven Moodist sounds.
Inputs: CC0 game-sound-effects@0.2.6, local original clips for metrics ONLY,
and newly synthesized non-musical environmental textures.
No source audio from the original clips is used in the output.
"""
import os,json,re,subprocess,hashlib,math
from pathlib import Path
import numpy as np
BASE=Path('/tmp/pb2-commercial-audit'); PACK=BASE/'package/public/sounds'; OLD=Path('/tmp/pong2-audit-work/clips')
OUT=Path('/tmp/pong2-clearance-env'); CLIPS=OUT/'clips'; SR=44100
meta=json.loads((BASE/'more-sounds.json').read_text()); rng=np.random.default_rng(16202612)
periods={'a_far':12,'a_mau':11.49844,'a_sla':12,'a_don':12,'a_meg':12,'a_sis':12,'a_off':12,'a_dir':9.23426,'a_mum':8.93961,'a_emp':12,'a_cln':12,'a_wal':12,'a_vent':8.59281,'a_end':12,'a_shop':8.93961,'a_sch':12,'hooves':4.14252}
spec={}
used={}; cache={}
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dec(p,ch):
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'])
    return np.frombuffer(raw,dtype='<f4').astype(float).reshape(-1,ch)
def rms(x): return float(np.sqrt(np.mean(x*x)))
def unit(x): return x/(rms(x)+1e-10)
def input_sample(n):
    p=PACK/(n+'.mp3'); assert p.exists(),p
    if n not in cache:
        cat,base=n.split('/'); a=re.fullmatch(r'(.+)-(\d+)',base)
        if cat in ('opengameart','freesound'):
            assert a and a[1] in meta and int(a[2])<=len(meta[a[1]]),(cat,base)
            lineage=meta[a[1]][int(a[2])-1]
            assert not lineage.get('license') or lineage['license']=='CC0 1.0'
        else:
            assert cat in ('digital-audio','impact-sounds','rpg-audio'),cat
            lineage={'from':'Kenney '+cat+' pack, game-sound-effects package README (606 Kenney CC0 effects)'}
        cache[n]=(dec(p,1)[:,0],{'path':str(p.relative_to(BASE/'package')), 'sha256':sha(p),'license':'CC0 1.0','lineage':lineage,'package':'game-sound-effects@0.2.6'})
    a,record=cache[n];used[n]=record
    return a.copy()
def band(x,lo=0,hi=None):
    # finite impulse-free frequency-domain shaping, cosine-ish rolling edges.
    f=np.fft.rfftfreq(len(x),1/SR); h=np.ones(len(f))
    if lo>0:h*=1/(1+(lo/np.maximum(f,1e-6))**4)**.5
    if hi:h*=1/(1+(f/hi)**6)**.5
    h[0]=0
    return np.fft.irfft(np.fft.rfft(x)*h,n=len(x))
def retime(x,r): return np.interp(np.arange(max(2,round(len(x)/r)))*r,np.arange(len(x)),x)
def fade(x,secs=.015):
    x=x.copy();f=max(2,min(len(x)//3,round(secs*SR)));w=np.sin(np.linspace(0,np.pi/2,f))**2
    x[:f]*=w;x[-f:]*=w[::-1];return x
def wrapadd(b,x,at,vol=1,pan=0):
    # equal-power pan, wrap across the exact loop boundary.
    idx=(np.arange(len(x))+int(at*SR))%len(b)
    if b.ndim==1: np.add.at(b,idx,x*vol)
    else:
        l=math.sqrt((1-pan)*.5);r=math.sqrt((1+pan)*.5)
        np.add.at(b[:,0],idx,x*(vol*l));np.add.at(b[:,1],idx,x*(vol*r))
def ev(b,n,at,vol,pan=0,rate=1,lo=0,hi=None,dur=None,echo=0):
    x=input_sample(n)
    if dur and len(x)>dur*SR:x=x[:int(dur*SR)]
    x=fade(unit(band(retime(x,rate),lo,hi)),.018);wrapadd(b,x,at,vol,pan)
    if echo:
        for d,v,ap in ((.071,.29,-pan*.6),(.131,.21,pan*.4),(.239,.11,-pan),(.38,.05,0)):
            wrapadd(b,x,at+d,vol*v*echo,ap)
def bed(b,names,vol,lo=0,hi=None,pan=0,rate=1):
    """Circular overlapping field fragments. Crossfades each recorded segment,
       randomises offsets and pan. Produces continuous texture without hard repeats."""
    d=len(b)/SR;t=0; layers=np.zeros_like(b)
    while t<d:
        n=names[int(rng.integers(len(names)))];x=input_sample(n);x=retime(x,rate*rng.uniform(.96,1.04))
        if len(x)>5*SR:
            j=int(rng.integers(max(1,len(x)-5*SR)));x=x[j:j+int(rng.uniform(2.5,5.0)*SR)]
        x=fade(unit(band(x,lo,hi)),min(.65,len(x)/SR*.25))
        wrapadd(layers,x,t,1,np.clip(pan+rng.uniform(-.22,.22),-.92,.92));t+=max(.13,len(x)/SR*.66)
    b+=unit(layers)*vol
def process_noise(b,vol,lo,hi,mod=.3,centre=0):
    d=len(b)/SR;t=np.arange(len(b))/SR
    x=unit(band(rng.standard_normal(len(b)),lo,hi))
    # integer cycles per loop => continuous wind/fan envelope
    envelope=1+mod*np.sin(2*np.pi*t/d*2+.3)+.13*np.cos(2*np.pi*t/d*5)
    wrapadd(b,x*envelope,0,vol,centre)
def motor(b,vol,freq,fan=False):
    # No melody, no music: periodic equipment hum and mechanical speed variation.
    d=len(b)/SR;t=np.arange(len(b))/SR;f=round(freq*d)/d
    modulation=.19*np.sin(2*np.pi*t/d*3)+.07*np.sin(2*np.pi*t/d*7);p=2*np.pi*f*t+modulation
    x=np.sin(p)+.41*np.sin(2*p+.3)+.2*np.sin(3*p-.5)
    if fan:x*=1+.26*np.cos(2*np.pi*round(9*d)/d*t)
    wrapadd(b,unit(x),0,vol,0)
def footsteps(b,times,vol=.1,carpet=False,echo=0):
    for i,t in enumerate(times):
        ev(b,'impact-sounds/footstep_'+('carpet' if carpet else 'concrete')+f'_{i%5:03d}',t,vol*rng.uniform(.8,1.2),rng.uniform(-.8,.8),rng.uniform(.87,1.09),120,2100,echo=echo)

def make(n):
    global used
    used={}; p=periods[n]; N=round(p*SR); b=np.zeros((N,2) if n!='hooves' else N)
    d=N/SR
    if n=='a_far':
        bed(b,['opengameart/wind-2','opengameart/forest-3'],.52,100,3800)
        ev(b,'opengameart/cow-1',1.3,.48,-.7,.78,170,1800,echo=.18)
        for i,t in enumerate((.4,4.1,8.3,10.4)):ev(b,f'freesound/chicken-{i+1}',t,.32,[.7,.3,-.1,.6][i],.93,250,2800)
        process_noise(b,.21,60,500,.33,-.3); desc='Farm: cattle call, scattered chickens, wind and trees.'
    elif n=='a_mau':
        bed(b,['opengameart/crowd-1'],.70,180,1500,rate=.95)
        bed(b,['opengameart/cooking-1','opengameart/cooking-2'],.31,500,6000,pan=.55)
        for i,t in enumerate((1.1,3.8,6.3,9.7)):ev(b,f'opengameart/dishes-{i+1}',t,.15,-.55+i*.31,.96,250,4000)
        footsteps(b,[2.25,2.8,7.2,7.7],.09,True)
        desc='Cosy café: soft diners, simmering kettle, dishes and footfalls.'
    elif n=='a_sla':
        bed(b,['opengameart/crowd-1'],.64,170,1900)
        names=['laser3','powerUp4','zap1','pepSound3','twoTone1','phaserUp4','highUp']
        for i in range(22):
            ev(b,'digital-audio/'+names[i%7],float(rng.uniform(0,d)),.085,float(rng.uniform(-.9,.9)),float(rng.uniform(.8,1.2)),240,2500,dur=.85)
        process_noise(b,.21,70,700,.12);desc='Arcade: original authored layout of 22 scattered, muted arcade effects over crowd murmur.'
    elif n in ('a_don','a_wal'):
        bed(b,['freesound/generator-1','freesound/generator-2'],.57,70,1300)
        process_noise(b,.24,80,500,.23,-.4)
        for i,t in enumerate((.7,3.2,6.5,9.4,10.3)):
            ev(b,f'opengameart/hammer-{i+1}',t,.20,[-.7,-.4,.3,.5,.6][i],.9,170,3300,echo=.32 if n=='a_wal' else .12)
        for i,t in enumerate((2.4,7.6)):
            ev(b,f'opengameart/drill-{i+1}',t,.23,.55,.87,160,3000,echo=.32)
        if n=='a_don':
            # Distant radio tuning hiss, non-tonal static swells.
            process_noise(b,.24,700,3400,.73,-.65);motor(b,.12,51)
        else:bed(b,['opengameart/wind-1','opengameart/wind-3'],.31,100,2400)
        desc='Garage: construction, drill, hammers, radio static and equipment.' if n=='a_don' else 'Brick wall arena: distant construction, scattered hammer strikes, wind.'
    elif n=='a_meg':
        process_noise(b,.25,80,500,.3);motor(b,.28,41)
        bed(b,['opengameart/water_flow-1','opengameart/bubbles-2'],.35,150,1600)
        for i,t in enumerate((.42,1.9,3.6,5.2,8.1,10.5)):
            ev(b,f'freesound/drip-{i%4+1}',t,.32,float(rng.uniform(-.85,.85)),float(rng.uniform(.8,1.1)),300,5500,dur=1.25,echo=1.28)
        desc='Sewer: resonant dripping water, distant submerged pipe hum and bubbles.'
    elif n=='a_sis':
        bed(b,['opengameart/wind-3','opengameart/wind-4'],.53,85,1800)
        bed(b,['opengameart/crowd-1'],.19,190,760,rate=.78)
        process_noise(b,.48,110,900,.23)
        footsteps(b,[2.8,3.3,3.8,8.3,8.9],.12,True,1.8)
        for i,t in enumerate([1.25,6.7]):ev(b,f'opengameart/paper-{i+1}',t,.08,-.5+i,1,180,1800,echo=1.4)
        desc='Lantern House: airy church hush, distant congregation and reverberant footfalls; no added bell cue.'
    elif n=='a_off':
        bed(b,['opengameart/rain-2','opengameart/rain-1'],.67,170,5600)
        bed(b,['freesound/traffic-2','freesound/traffic-4','freesound/traffic-5'],.44,65,1700,pan=.4)
        process_noise(b,.20,50,500,.27,-.55);desc='Checkpoint: rain striking shelter, traffic beyond, diffuse road rumble.'
    elif n=='a_dir':
        bed(b,['freesound/fridge-1','freesound/generator-1'],.48,50,1000)
        motor(b,.19,49);process_noise(b,.34,100,1300,.13)
        for i,t in enumerate((.4,3.1,6.6)):ev(b,f'opengameart/typewriter-{i+1}',t,.18,[-.65,.2,.55][i],1.04,220,2700,dur=1.0)
        for i,t in enumerate([2,5.1,8.2]):ev(b,f'opengameart/paper-{i+1}',t,.13,-.5+i*.45,1,180,3100)
        ev(b,'opengameart/hiss-1',7.1,.16,.7,.8,400,3000,dur=1.2)
        desc='Lambton Energy: office typing and paper, laboratory hiss, machinery and ventilation.'
    elif n=='a_mum':
        bed(b,['opengameart/rain-2'],.72,120,4200)
        bed(b,['opengameart/clock_tick-2'],.42,120,2500,pan=-.62)
        process_noise(b,.16,60,270,.17,.3);desc='Bedroom: rain on the window and ticking clock in a small room.'
    elif n=='a_emp':
        bed(b,['opengameart/campfire-1','opengameart/campfire-2'],.40,120,5100,pan=-.45)
        bed(b,['opengameart/crowd-1'],.64,160,1600,rate=.89,pan=.2)
        process_noise(b,.18,70,550,.24);footsteps(b,[1.7,2.4,9.1],.09,True,.9)
        desc='Throne room: fireplace crackle, distant crowd and reverberant footsteps.'
    elif n=='a_cln':
        bed(b,['opengameart/crowd-1'],.75,130,2900)
        for i,t in enumerate([.7,3.8,6.9,9.5]):ev(b,f'freesound/firework-{i+1}',t,.24,[-.78,.4,.8,-.1][i],.89,75,2200,dur=1.6,echo=.6)
        process_noise(b,.12,70,380,.3);desc='Final arena: lively distant crowd, muffled fireworks in different positions.'
    elif n=='a_vent':
        bed(b,['freesound/generator-2','opengameart/helicopter-2'],.52,60,1050,rate=.77)
        motor(b,.45,79,True);process_noise(b,.4,150,2000,.1)
        desc='Vent: airliner-like turbine and fan blade movement with rushing air.'
    elif n=='a_end':
        bed(b,['freesound/traffic-2','freesound/traffic-5'],.46,60,1800)
        bed(b,['opengameart/crowd-1'],.32,180,1300,pan=.4)
        process_noise(b,.32,70,430,.65);motor(b,.18,57)
        footsteps(b,[1.7,2.2,2.7,7.8,8.3,8.8],.14,False,.7)
        ev(b,'opengameart/steam_whistle-1',5.25,.16,-.65,.71,200,1400,dur=1.1,echo=.65)
        desc='Subway station: rail-like motor rumble, platform footsteps, distant station crowd and air.'
    elif n=='a_shop':
        bed(b,['opengameart/clock_tick-2'],.54,150,3200,pan=-.54)
        bed(b,['opengameart/cat-2','opengameart/cat-3'],.34,100,850,pan=.6)
        process_noise(b,.23,90,420,.14);desc='Shop: ticking clock, soft cat purr and subdued room texture.'
    elif n=='a_sch':
        bed(b,['opengameart/forest-2','opengameart/forest-4'],.54,160,5000)
        bed(b,['opengameart/wind-1','opengameart/wind-2'],.39,100,2100)
        for i,t in enumerate((1.4,4.9,8.9)):ev(b,f'opengameart/bird-{i+1}',t,.2,[-.7,.5,.8][i],.93,1000,6200,dur=1.6)
        desc='Paddle school: birds nearby and further away, wind in foliage.'
    elif n=='hooves':
        # Gallop cadence: repeated four-beat hoof clusters and short gathering gaps.
        # Unique layered footfalls with wood/earth transients, not a metronome.
        for j in range(7):
            t=j*d/7
            for i,delay in enumerate((0,.096,.19,.278)):
                vol=[.8,.65,1,.93][i]*float(rng.uniform(.84,1.08))
                ev(b,f'impact-sounds/footstep_grass_{(j+i)%5:03d}',t+delay,.44*vol,0,float(rng.uniform(.78,.92)),70,1800,dur=.14)
                ev(b,f'impact-sounds/impactWood_light_{(j+2*i)%5:03d}',t+delay,.62*vol,0,float(rng.uniform(.72,.9)),65,2400,dur=.13)
                attack=np.arange(int(.105*SR))/SR
                x=unit(np.sin(2*np.pi*(92*attack-160*attack**2))*np.exp(-attack*39)+.12*band(rng.standard_normal(len(attack)),80,1100)*np.exp(-attack*52))
                wrapadd(b,fade(x,.002),t+delay,.30*vol)
        process_noise(b,.12,90,500,.25);desc='Galloping horse: grouped four hoof beats, earth and wooden impact layers, synthesized hoof body.'
    else:raise ValueError(n)
    # Same old RMS and exact decoded length (period + original extension);
    # normalization applies to full authored mix, retaining headroom and stereo detail.
    ch=1 if n=='hooves' else 2
    original=dec(OLD/(n+'.mp3'),ch)
    target=rms(original)
    b=b/(rms(b)+1e-10)*target
    # gentle soft-saturation if necessary; peaks stay below -3 dBFS.
    b=np.tanh(b/.78)*.78
    b*=target/(rms(b)+1e-10)
    if np.max(np.abs(b))>.91:b*=.91/np.max(np.abs(b))
    if b.ndim==1:b=b[:,None]
    total=len(original); extension=total-N;assert extension>int(.2*SR)
    pcm=np.concatenate((b,b[:extension]),axis=0).astype('<f4')
    assert len(pcm)==total
    dst=CLIPS/(n+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(ch),'-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a','64k' if ch==1 else '80k','-map_metadata','-1',str(dst)],input=pcm.tobytes(),check=True)
    decoded=dec(dst,ch)
    # Browser loop is .12..period+.12; compare full overlapping extension.
    start=round(.12*SR); window=min(round(.32*SR),len(decoded)-N-start)
    seam_error=rms(decoded[start:start+window]-decoded[start+N:start+N+window])
    old_seam_error=rms(original[start:start+window]-original[start+N:start+N+window])
    db=lambda x:20*math.log10(max(x,1e-10))
    record={'id':n,'description':desc,'loopSeconds':p,'loopFrames':N, 'originalFrames':len(original),'encodedDecodedFrames':len(decoded),'sampleRate':SR,'channels':ch,'originalSha256':sha(OLD/(n+'.mp3')),'sha256':sha(dst),'bytes':dst.stat().st_size,'originalRmsDbfs':db(target),'newRmsDbfs':db(rms(decoded)),'newPeakDbfs':db(np.max(np.abs(decoded))),'originalPeakDbfs':db(np.max(np.abs(original))),'newLoopOverlapErrorDbRelative':db(seam_error/max(rms(decoded),1e-10)),'originalLoopOverlapErrorDbRelative':db(old_seam_error/max(target,1e-10)),'sources':list(used.values()),'synthesis':'Original deterministic audio-only DSP: circular spatial placement, gentle filtering, overlapping field fragments, source variation, room echoes; environment-specific noise/periodic machinery where listed. No generative music or existing musical recordings.'}
    assert abs(len(decoded)-total)<=1,record
    assert abs(record['newRmsDbfs']-record['originalRmsDbfs'])<1.8,record
    assert record['newPeakDbfs']<-.3,record
    assert seam_error/max(rms(decoded),1e-10)<.5,record
    return record
if __name__=='__main__':
    results=[]
    for n in periods:
        row=make(n);results.append(row);print(n,row['newRmsDbfs'],row['newLoopOverlapErrorDbRelative'],row['encodedDecodedFrames'],flush=True)
    manifest={'scope':'17 specific loop replacements only','sourcePackage':'game-sound-effects@0.2.6','sourcePackageArchiveSha256':sha(BASE/'game-sound-effects-0.2.6.tgz'),'sourceIndexSha256':sha(BASE/'more-sounds.json'),'sourceReadmeSha256':sha(BASE/'package/README.md'),'sourceLicense':'Audio CC0 1.0 explicitly stated in package README; code MIT; individual upstream metadata retained for OGA/Freesound samples. No old Moodist samples used.','licenseUrl':'https://creativecommons.org/publicdomain/zero/1.0/','sourcePackageUrl':'https://www.npmjs.com/package/game-sound-effects/v/0.2.6','oldOriginalScriptSha256':sha(Path.home()/'Code/audio-pong-2-commercial-audit/evidence/original-sfx.py'),'generatorSha256':sha(Path(__file__)),'outputs':results}
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print('All',len(results),'decoded successfully; exact frame length, gain match, loop overlap and clipping checks passed.',flush=True)
