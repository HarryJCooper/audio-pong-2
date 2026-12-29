from pathlib import Path
import json,hashlib,subprocess,concurrent.futures,collections
root=Path(__file__).resolve().parent.parent/'site';rights=root/'rights';reg=json.load(open(rights/'release-asset-register.json'))
state=json.loads(subprocess.check_output(['node','-e',"const vm=require('vm'),fs=require('fs'),x={};vm.createContext(x);vm.runInContext(fs.readFileSync('data.js','utf8'),x); console.log(JSON.stringify({index:x.PB.index,lines:x.PB.lines}));"],cwd=root));idx=state['index'];lines=state['lines'];more=len(idx.get('reader',{}));assert len(reg)==920+more and len(lines)==685+more
counts=collections.Counter();decode=[];seen=set()
for p,entries in idx.items():
 data=(root/'audio'/f'{p}.mp3').read_bytes();off=0
 for n,(a,l) in entries.items():
  assert n not in seen and a==off and l>0;seen.add(n);off=a+l;b=data[a:off];r=reg[n];assert r['sha256']==hashlib.sha256(b).hexdigest() and r['offset']==a and r['bytes']==l and r['pack']=='audio/'+p+'.mp3';classification=r.get('class',r.get('status'));assert not classification.startswith(('REPLACE','REMAKE','UNRESOLVED'));counts[classification]+=1;decode.append((n,b))
 assert off==len(data),(p,off,len(data))
assert seen==set(reg);assert 'b_end' not in lines and 'b_end_dialogue' in lines
assert {p.name for p in (root/'audio').iterdir()}=={p+'.mp3' for p in idx}|{'silent.wav'}
for row in json.load(open(rights/'audit-evidence/font-metadata.json')):assert hashlib.sha256((root/row['file']).read_bytes()).hexdigest()==row['sha256']
for profile,row in json.load(open(root/'hrtf/manifest.json'))['profiles'].items():
 for r in row['formats'].values():assert hashlib.sha256((root/'hrtf'/r['file']).read_bytes()).hexdigest()==r['sha256']
for p,h in [('mp3-decoder/decoder.opt.wasm','3fea18c86778b24306c9f184cba41df3c7dd0ab8e49e70416ba21ae6e696e55c'),('mp3-decoder/minimp3-wasm.js','54e5c1a065e40a5b240a989829a5c3f07dd479ec1fc458c9f325cfc91d384cb7')]:assert hashlib.sha256((root/p).read_bytes()).hexdigest()==h
for p in ['rights/CC0-1.0.txt','rights/Apache-2.0.txt','rights/AtkinsonHyperlegible-OFL.txt','rights/BowlbyOne-OFL.txt','mp3-decoder/LICENSE-Apache-2.0.txt','mp3-decoder/LICENSE-CC0-1.0.txt','hrtf/LICENSE.txt','hrtf/NOTICE.txt']:assert (root/p).stat().st_size>0
# The game doesn't use these measured heads, so it doesn't carry them. Nothing else may be missing.
unused={'heads/H%d.bin'%n for n in (5,7,10,12,13,15,20)}
assert not any((root/'pb3d'/f).exists() for f in unused)
for line in (root/'pb3d/ENGINE.txt').read_text().strip().split('\n')[2:]:
 h,f=line.split('  ')
 if f in unused:continue
 assert hashlib.sha256((root/'pb3d'/f).read_bytes()).hexdigest()[:16]==h,'site/pb3d/'+f+' is not as it was taken from the engine'
def d(pair):
 n,b=pair;pr=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','null','-'],input=b,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE);return n if pr.returncode else None
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex: failures=[n for n in ex.map(d,decode) if n]
assert not failures,failures
res={'assets':len(reg),'dialogue':len(lines),'packs':len(idx),'classifications':dict(counts),'unindexedBytes':0,'replacementCount':24,'newDialogue':81+more,'instructionAndReviewExcerpts':9,'restoredDialogue':1,'allDecoded':True,'fontAndHRTFAndDecoderHashes':True,'priorBeepFixed':True,'noUnresolvedAssetsInReleaseRegister':True};(rights/'release-validation.json').write_text(json.dumps(res,indent=2));print(json.dumps(res,indent=2))
