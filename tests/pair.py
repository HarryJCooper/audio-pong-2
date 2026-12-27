"""Plays two browsers against each other. pair.py <host url> <guest url> <seconds> [scenario]"""
import asyncio,sys,json,time,os
from playwright.async_api import async_playwright as P
R=os.path.dirname(os.path.abspath(__file__))+'/'; BOT=open(R+'bot.js').read()
HU,GU,SECS=sys.argv[1],sys.argv[2],float(sys.argv[3]); SC=sys.argv[4] if len(sys.argv)>4 else ''
SPY="""window.GAP=[];window.VOL=[];{const a=NetCourt.prototype.atThem,k=NetCourt.prototype.take;NetCourt.prototype.atThem=function(b){this.tA=performance.now();a.call(this,b)};NetCourt.prototype.take=function(m){const out=this.balls[0];GAP.push(this.tA?Math.round(performance.now()-this.tA):out?-Math.round((1-out.y)/out.vy*1000):null);this.tA=0;k.call(this,m)};}window.HITS=[];window.EV=[];window.SAID=[];new MutationObserver(()=>{const t=document.getElementById('cap').innerText;if(t&&SAID.at(-1)!==t)SAID.push(t)}).observe(document.getElementById('cap'),{childList:true,subtree:true,characterData:true});"""
async def page(b,name,errs,mic=True):
    c=await b.new_context(viewport={'width':390,'height':780},permissions=['microphone','clipboard-read','clipboard-write'] if mic else ['clipboard-read','clipboard-write']); p=await c.new_page()
    p.on('console',lambda m:errs.append(name+' '+m.text[:300]) if m.type in('error','warning') else None); p.on('pageerror',lambda e:errs.append(name+' PAGEERR '+str(e)[:500])); return p
ST="""()=>({cap:document.getElementById('cap').innerText.slice(0,90),m:document.getElementById('pad').dataset.m,stat:document.getElementById('ostat').innerText,score:AP.C&&AP.C.score,net:net&&{up:net.up,both:net.both,ph:net.s&&net.s.phase,n:net.s&&net.s.n,wins:net.s&&net.s.wins,arena:net.s&&net.s.arena,rule:net.s&&net.s.rule,ping:Math.round(net.ping),their:Math.round(net.theirPing),mic:net.v.on,them:net.theirMic,hearing:net.v.speaking||false}})"""
async def main():
    errs=[]
    async with P() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        h=await page(b,'HOST',errs); g=await page(b,'GUEST',errs)
        await h.goto(HU); await h.wait_for_selector('#oopen:not([hidden])'); await h.click('#oopen'); await h.fill('#oname','Harriet'); await h.screenshot(path='/tmp/p_panel.png',full_page=True)
        await h.select_option('#omouth','mau'); await h.click('#omake'); await h.wait_for_function("document.getElementById('olink').value"); link=await h.evaluate("document.getElementById('olink').value"); await asyncio.sleep(1); await h.screenshot(path='/tmp/p_link.png',full_page=True); print(link)
        code=link.split('c=')[1]; await g.goto(GU+'?c='+code); await g.wait_for_selector('#online:not([hidden])'); await asyncio.sleep(1); await g.screenshot(path='/tmp/p_guest.png',full_page=True); await g.fill('#oname','Sam <b>'); await g.select_option('#omouth','emp')
        for q in (h,g): await q.evaluate(SPY+BOT+(';BOT(.75);0' if q is h else ';BOT(.45);0'))
        await g.click('#omake'); t=time.time(); lastp=0; done=set()
        while time.time()-t<SECS:
            await asyncio.sleep(1); el=time.time()-t
            for q in (h,g):   # press on when a menu or chat is waiting
                await q.evaluate("()=>{const m=document.getElementById('pad').dataset.m;if(AP.onTap&&(m==='menu'||m==='talk')&&Math.random()<.5){const k=m==='menu'?(Math.random()<.6?'R':'A'):(Math.random()<.4?'L':Math.random()<.5?'R':'A');AP.press(k);setTimeout(()=>AP.release(k),50)}}")
            if SC=='drop' and el>40 and 'd' not in done: done.add('d'); await g.evaluate("net.ws.close()"); print('  -- guest line cut')
            if SC=='reload' and el>40 and 'd' not in done: done.add('d'); await g.reload(); await g.wait_for_selector('#online:not([hidden])'); print('  -- guest reloaded, panel says:',await g.inner_text('#ohead')); await asyncio.sleep(3); await g.evaluate(SPY+BOT+';BOT(.45);0'); await g.click('#omake')
            if SC=='pause' and el>35 and 'd' not in done: done.add('d'); await g.evaluate('AP.pause()'); await asyncio.sleep(6); print('  -- paused; host sees',await h.evaluate(ST)); await g.evaluate('AP.resume()')
            if SC=='quit' and el>35 and 'd' not in done: done.add('d'); await g.evaluate('AP.pause()'); await g.click('#quit'); print('  -- guest quit')
            if SC=='third' and el>10 and 'd' not in done:
                done.add('d'); x=await page(b,'THIRD',errs); await x.goto(GU+'?c='+code); await x.wait_for_selector('#online:not([hidden])'); await x.click('#omake'); await asyncio.sleep(6); print('  -- third person sees:',await x.inner_text('#ostat')); await x.close()
            if el-lastp>12: lastp=el; print(round(el),'H',json.dumps(await h.evaluate(ST))); print('   G',json.dumps(await g.evaluate(ST)),flush=True)
        await h.screenshot(path='/tmp/p_h.png'); await g.screenshot(path='/tmp/p_g.png')
        print('HOST SAID',await h.evaluate('SAID')); print('GUEST SAID',await g.evaluate('SAID')); print('GAPS ms after ball got there (minus = answered early)',await h.evaluate('GAP'),await g.evaluate('GAP')); print('ERR',list(dict.fromkeys(errs))[:12]); await b.close()
asyncio.run(main())
