import asyncio,os
from playwright.async_api import async_playwright as P
async def main():
    async with P() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); g=await b.new_page(); e=[]; g.on('pageerror',lambda x:e.append(str(x)))
        await g.goto(os.environ.get('URL','http://127.0.0.1:8787/')); await g.click('#begin'); await g.wait_for_selector('#game:not([hidden])'); await asyncio.sleep(3)
        await g.evaluate("PB.ctx.suspend()"); await asyncio.sleep(1); print('cut -> paused',await g.evaluate("AP.paused+' '+!document.getElementById('menu').hidden")); await g.click('#resume'); await asyncio.sleep(1.5); print('resumed',await g.evaluate("AP.paused+' '+PB.ctx.state"))
        await g.evaluate("window.OLD=0;AP.go(async()=>{await PB.getPack('emp');await PB.warm(['emp_hi','emp_hi2','a_emp','u_emp']);OLD=1});0"); await asyncio.sleep(.075); await g.evaluate("AP.quit()"); await asyncio.sleep(5); print('old scene carried on:',await g.evaluate('OLD'),'| now in',await g.evaluate("document.getElementById('pad').dataset.m")); print('ERR',e); await b.close()
asyncio.run(main())
