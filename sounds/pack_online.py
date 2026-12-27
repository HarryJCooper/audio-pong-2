"""Joins the online lines into audio/online.mp3 and lists them in data.js. usage: pack_online.py <folder of finished wavs>
A line with no recording yet becomes a short silence, so the game still runs."""
import sys,os,json,subprocess,hashlib
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; sys.path.insert(0,R+'voices'); from newlines import N
D=sys.argv[1] if len(sys.argv)>1 else ''; out=b''; idx={}; miss=[]
for k in N:
    f=os.path.join(D,k+'.wav'); src=['-i',f]
    if not os.path.exists(f): miss.append(k); src=['-f','lavfi','-t','0.8','-i','anullsrc=r=24000:cl=mono']
    d=subprocess.run(['ffmpeg','-v','error',*src,'-ac','1','-ar','24000','-b:a','40k','-write_xing','1','-id3v2_version','0','-map_metadata','-1','-f','mp3',f'/tmp/{k}.mp3','-y'],check=True) and open(f'/tmp/{k}.mp3','rb').read()
    idx[k]=[len(out),len(d)]; out+=d
open(R+'site/audio/online.mp3','wb').write(out); M='// ---- online matches\n'; C='\n// ---- positions after replacing sounds with tools/clips.py\nPB.index = '
s,_,tail=open(R+'site/data.js').read().partition(C); s=s.split(M)[0].rstrip('\n')+'\n'
s+=M+'Object.assign(PB.lines, '+json.dumps({k:list(v) for k,v in N.items()},ensure_ascii=False)+');\nPB.index.online = '+json.dumps(idx)+';\n'
if tail: s+=C+json.dumps({**json.loads(tail.strip().rstrip(';')),'online':idx})+';\n'   # keep what clips.py changed
open(R+'site/data.js','w').write(s); print(len(N),'lines',len(out)//1024,'KB, silent:',len(miss))
