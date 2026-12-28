import asyncio,sys,json,time,os
from playwright.async_api import async_playwright as P
# run.py jobs.json : each job is [name, javascript, seconds]. Opens the game, starts the bot, runs the script, prints errors and where it got to
R=os.path.dirname(os.path.abspath(__file__))+'/'; BOT=open(R+'bot.js').read()+';BOT(.9);0'
async def one(b,name,js,secs,size=(390,780)):
    c=await b.new_context(viewport={'width':size[0],'height':size[1]}); pg=await c.new_page(); errs=[]
    pg.on('console',lambda m:errs.append(m.text[:200]) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)[:400]))
    if os.environ.get('HANDS')=='touch': await pg.add_init_script(path=R+'touch-hands.js')
    await pg.route('**/fonts.g*/**',lambda r:r.abort()); await pg.goto(os.environ.get('URL','http://127.0.0.1:8787/')); await pg.evaluate(BOT); await pg.evaluate("AP.save.seen=1;AP.save.school=1"); await pg.click('#begin'); await pg.wait_for_selector('#game:not([hidden])',timeout=60000)
    await pg.evaluate("window.SAID=[];new MutationObserver(()=>{const t=document.getElementById('cap').innerText;if(t&&SAID.at(-1)!==t)SAID.push(t)}).observe(document.getElementById('cap'),{childList:true,subtree:true,characterData:true})")
    await pg.evaluate('()=>{'+js+'}'); t=time.time()
    while time.time()-t<secs and not await pg.evaluate('!!window.DONE'): await asyncio.sleep(.5)
    st=await pg.evaluate("JSON.stringify({done:window.DONE||0,scene:document.getElementById('who').innerText,score:AP.C&&AP.C.score,touch:window.touchStats,save:AP.save,said:SAID.length,last:SAID.slice(-3)})")
    await pg.screenshot(path=f'/tmp/ap_{name}.png'); await c.close(); return f'[{name}] {round(time.time()-t)}s {st}\n   ERR {list(dict.fromkeys(errs))[:6]}'
async def main():
    jobs=json.load(open(sys.argv[1])); 
    async with P() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
        for r in asyncio.as_completed([one(b,*j) for j in jobs]): print(await r,flush=True)
        await b.close()
asyncio.run(main())
