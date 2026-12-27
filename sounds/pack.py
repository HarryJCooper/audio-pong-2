"""Encodes every sound to mp3 and joins them into one file per place. Each slice is a complete mp3."""
import sys,os,json,glob,subprocess,shutil
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); R=os.environ.get('AP',H+'/../work')+'/'; sys.path.insert(0,H+'/../voices'); from lines import L
S=R+'wav/s/'; V=R+'wav/v/'; E=R+'wav/mp3/'; os.makedirs(E,exist_ok=True); os.makedirs(R+'game/audio',exist_ok=True)
fx=[os.path.basename(f)[:-4] for f in sorted(glob.glob(S+'*.wav'))]
def enc(a):
    n,src=a; o=E+n+'.mp3'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(src): return
    q=['-ac','1','-ar','24000','-b:a','40k'] if n in L else ['-b:a','80k'] if n[:2] in('u_','a_','c_') and n not in L else ['-ac','1','-b:a','64k']
    subprocess.run(['ffmpeg','-v','error','-y','-i',src,*q,'-write_xing','1','-id3v2_version','0','-map_metadata','-1',o],check=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(enc,[(n,S+n+'.wav') for n in fx]+[(k,V+k+'.wav') for k in L]))
F='far mau sla don meg sis off dir mum emp cln'.split(); packs={p:[] for p in ['main',*F,'wal','vent','end']}
for n in list(L)+fx:
    p=n.split('_')[0] if n in L and n.split('_')[0] in F else n[2:] if n not in L and n[:2] in('a_','u_','b_') and n[2:] in packs else 'main'
    packs[p].append(n)
idx={}
for p,ns in packs.items():
    out=b''; idx[p]={}
    for n in ns: d=open(E+n+'.mp3','rb').read(); idx[p][n]=[len(out),len(d)]; out+=d
    open(R+f'game/audio/{p}.mp3','wb').write(out)
lo={}; [lo.update(json.load(open(f))) for f in glob.glob(R+'wav/loops_*.json')]
open(R+'game/data.js','w').write("'use strict';\nglobalThis.PB = {};\n// loop lengths in seconds\nPB.loops = "+json.dumps({k:round(v,5) for k,v in lo.items()})+";\n// every spoken line: [speaker, words]\nPB.lines = {\n"+",\n".join(f'  {k}: {json.dumps(list(l),ensure_ascii=False)}' for k,l in L.items())+"\n};\n// where each sound sits: pack: { name: [first byte, length] }\nPB.index = "+json.dumps(idx)+";\n")
subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','1','-b:a','32k',R+'game/audio/silent.mp3'],check=True)
print({p:os.path.getsize(R+f'game/audio/{p}.mp3')//1024 for p in packs},'KB total',sum(os.path.getsize(f) for f in glob.glob(R+'game/audio/*'))//1024)
