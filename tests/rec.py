# records the real output of a match, then measures loudness, and whether the ball is heard on the side where it is
import asyncio,base64,json,subprocess,sys,os,numpy as np
from playwright.async_api import async_playwright as P
BOT=open(os.path.dirname(os.path.abspath(__file__))+'/'+'bot.js').read()+';BOT(.9);0'; ids=[int(a) for a in sys.argv[1:]]
async def one(b,i):
    pg=await b.new_page(); await pg.route('**/fonts.g*/**',lambda r:r.abort()); await pg.goto(os.environ.get('URL','http://127.0.0.1:8787/')); await pg.evaluate(BOT); await pg.evaluate("AP.save.seen=1"); await pg.click('#begin'); await pg.wait_for_selector('#game:not([hidden])')
    await pg.evaluate("""i=>{window.SKIP=0;const d=PB.ctx.createMediaStreamDestination();PB.end.connect(d);const r=window.REC=new MediaRecorder(d.stream,{audioBitsPerSecond:192000});window.CH=[];r.ondataavailable=e=>CH.push(e.data);window.TR=[];AP.go(async()=>{r.start();window.T0=PB.now();const h=AP.hook;AP.hook=(c,dt,g,w)=>{const b=c.balls.find(b=>!b.fake&&b.vy<0);if(b&&c.live)TR.push([PB.now()-T0,b.x-c.p.x,b.y]);h(c,dt,g,w)};await AP.modes.match(i);window.DONE=1;await new Promise(()=>{})})}""",i)
    for _ in range(110):
        await asyncio.sleep(1)
        if await pg.evaluate('!!window.DONE'): break
    s=await pg.evaluate("()=>new Promise(r=>{REC.onstop=async()=>{const u=new Uint8Array(await new Blob(CH).arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));r(btoa(s))};REC.stop()})"); tr=await pg.evaluate('TR'); f=f'/tmp/rec{i}.webm'; open(f,'wb').write(base64.b64decode(s)); await pg.close()
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2); l=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I=l.split('Integrated loudness:')[1].split('I:')[1].split()[0]; pk=l.split('Peak:')[-1].split()[0]; tr=np.array(tr); out=[]
    ls=0;n=0
    for lo,hi in((-2,-.7),(-.7,-.3),(-.12,.12),(.3,.7),(.7,2)):
        v=[]
        for t,o,y in tr:
            if lo<o<hi and y<.8: a=int((t+.02)*24000); w=x[a:a+1200]; 
            else: continue
            if len(w)==1200: e=(w**2).mean(0)+1e-9; v.append(10*np.log10(e[1]/e[0]))
        out.append(f'{(lo+hi)/2:+.1f}:{np.median(v):+.1f}dB({len(v)})' if v else 'none')
    print(i,'LUFS',I,'peak',pk,'secs',len(x)//24000,'| right minus left by ball offset',' '.join(out),flush=True)
async def main():
    async with P() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']); await asyncio.gather(*[one(b,i) for i in ids]); await b.close()
asyncio.run(main())
