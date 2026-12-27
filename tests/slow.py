"""A slow, uneven connection: slow.py <listen> <to> <ms each way> <jitter ms>"""
import asyncio,sys,random
A,B,D,J=map(int,sys.argv[1:5])
async def pipe(r,w):
    q=asyncio.Queue(); loop=asyncio.get_running_loop()
    async def out():
        last=0
        while True:
            t,d=await q.get(); last=max(last,t); await asyncio.sleep(max(0,last-loop.time()))
            if d is None: w.close(); return
            w.write(d); await w.drain()
    o=asyncio.create_task(out())
    try:
        while (d:=await r.read(65536)): q.put_nowait((loop.time()+(D+random.random()*J)/1000,d))
    except Exception: pass
    q.put_nowait((0,None)); await asyncio.gather(o,return_exceptions=True)
async def con(r,w):
    try: r2,w2=await asyncio.open_connection('127.0.0.1',B)
    except Exception: w.close(); return
    await asyncio.gather(pipe(r,w2),pipe(r2,w))
async def main(): 
    s=await asyncio.start_server(con,'127.0.0.1',A); await s.serve_forever()
asyncio.run(main())
