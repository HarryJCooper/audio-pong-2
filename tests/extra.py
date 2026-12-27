import asyncio,sys,os; U=os.environ.get('URL','http://127.0.0.1:8787/'); sys.argv=['x',U,U,'1']
src=open(os.path.dirname(os.path.abspath(__file__))+'/'+'pair.py').read().replace('asyncio.run(main())',''); exec(src)
async def go():
    errs=[]
    async with P() as p:
        b=await p.chromium.launch(channel='chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream'])
        h=await page(b,'HOST',errs,True); g=await page(b,'GUEST',errs,False)   # guest refuses the microphone
        await h.goto(HU); await h.wait_for_selector('#oopen:not([hidden])'); await h.click('#oopen'); await h.select_option('#omicmode','gaps'); await h.click('#omake'); await h.wait_for_selector('#oroom:not([hidden])'); await h.click('#ocopy'); link=await h.evaluate('navigator.clipboard.readText()'); print('copied',link,'|',await h.inner_text('#ostat'))
        await h.screenshot(path='/tmp/x_link.png')
        await g.goto(link); await g.wait_for_selector('#online:not([hidden])'); await g.click('#oprac'); await asyncio.sleep(14)
        print('H',await h.evaluate(ST)); print('G practising',await g.evaluate(ST)); await g.screenshot(path='/tmp/x_prac.png')
        for q in (h,g): await q.evaluate(BOT+';BOT(.6);0')
        t=time.time()
        while time.time()-t<75:
            await asyncio.sleep(2); s=[await q.evaluate(ST) for q in (h,g)]
            if int(time.time()-t)%10<2: print('H',s[0]['m'],s[0]['cap'][:60],s[0]['score'],'mic',s[0]['net']['mic'],'| G',s[1]['m'],s[1]['cap'][:60],s[1]['score'],'mic',s[1]['net']['mic'])
            if s[0]['m']=='talk': await h.screenshot(path='/tmp/x_talk.png')
            if s[0]['m']=='game': await h.screenshot(path='/tmp/x_game.png')
        await h.set_viewport_size({'width':780,'height':360}); await asyncio.sleep(1); await h.screenshot(path='/tmp/x_land.png')
        # leave through the pause menu, then open a friend from the audio menu
        await h.evaluate('AP.pause()'); await h.click('#quit'); await asyncio.sleep(3); await h.evaluate("AP.openOnline()"); await asyncio.sleep(1); print('past courts:',await h.inner_text('#opast')); print('ERR',list(dict.fromkeys(errs))); await b.close()
asyncio.run(go())
