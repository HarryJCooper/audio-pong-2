from pathlib import Path
import json,hashlib,subprocess,shutil,csv
root=Path(__file__).resolve().parent.parent
rights=root/'rights';aud=root/'audio';backup=Path('/tmp/pong2-improved-before-clearance-audio');assert not backup.exists();shutil.copytree(aud,backup)
# Evaluate data.js as JS because it combines source literal and verified new voice maps.
snapshot=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs'),vm=require('vm');const x={};vm.createContext(x);vm.runInContext(fs.readFileSync('data.js','utf8'),x);console.log(JSON.stringify({index:x.PB.index,lines:x.PB.lines,loops:x.PB.loops}));"],cwd=root));idx=snapshot['index'];lines=snapshot['lines'];orig=json.loads((rights/'original-asset-register.json').read_text());newvoice={}
for n in ['guideplus','phasecoach']:
 m=json.loads((rights/(n+'-manifest.json')).read_text());assert hashlib.sha256((backup/(n+'.mp3')).read_bytes()).hexdigest()==m['pack_sha256'];
 for ident,span in m['index'][n].items():newvoice[ident]={'source_manifest':n+'-manifest.json','class':'original Qwen VoiceDesign dialogue','voice_model':m['model'],'model_license':m['model_license'],'role':m['lines'][ident][0],'text':m['lines'][ident][1]}
E=json.loads((rights/'clearance-environment-manifest.json').read_text());e={x['id']:x for x in E['outputs']};C=json.loads((rights/'clearance-crowd-manifest.json').read_text());c=C['effects']; repl={}
for n,row in e.items():
 f=Path('/tmp/pong2-clearance-env/clips')/(n+'.mp3');b=f.read_bytes();assert hashlib.sha256(b).hexdigest()==row['sha256'];repl[n]=(b,{'source_manifest':'clearance-environment-manifest.json','class':'CC0 exact-source ambience and original synthesis','sources':row['sources'],'replaces_original':True})
for n,row in c.items():
 f=Path('/tmp/pong2-clearance-crowd/delivery')/(n+'.mp3');b=f.read_bytes();assert hashlib.sha256(b).hexdigest()==row['mp3_sha256'];repl[n]=(b,{'source_manifest':'clearance-crowd-manifest.json','class':'original bespoke Qwen/verified CC0 or authenticated Qwen derived effect','replaces_original':True,'model_license':C['model_license']})
new_index={};reg={};seen=set();removed=0
for pack,entries in idx.items():
 prev=(backup/(pack+'.mp3')).read_bytes();parts=[];offset=0;ni={};total_old=0
 for n,(a,l) in entries.items():
  assert n not in seen,n;seen.add(n);old=prev[a:a+l];assert len(old)==l;total_old+=l
  if n in repl:b,rec=repl[n]
  elif n in newvoice:b=old;rec=newvoice[n]
  else:
   assert n in orig,n;assert hashlib.sha256(old).hexdigest()==orig[n]['sha256'],n;b=old;rec={k:v for k,v in orig[n].items() if k not in ['pack','offset','bytes','sha256']}
   if n=='b_end':rec.update({'has_dialogue':False,'speaker':None,'spoken_text':None,'status':'PROCEDURAL_BEEP_COLLISION_FIXED','note':'Independent b_end_dialogue restores Colin’s speech; beep preserved.'})
   assert not str(rec.get('status','')).startswith(('REPLACE','REMAKE','UNRESOLVED')), (n,rec.get('status'))
  ni[n]=[offset,len(b)];parts.append(b);reg[n]={**rec,'id':n,'pack':'audio/'+pack+'.mp3','offset':offset,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()};offset+=len(b)
 removed+=len(prev)-total_old;(aud/(pack+'.mp3')).write_bytes(b''.join(parts));new_index[pack]=ni
assert set(repl)<=seen;assert len(seen)==776, len(seen)
# Remove legacy mislabeled dialogue ID from lines; actual b_end beep remains in its original functional pack.
lines.pop('b_end',None);assert 'b_end_dialogue'in lines and 'b_end'in seen
p=root/'data.js';s=p.read_text();assert '// Commercial reindex' not in s;s+='\n// Commercial reindex: exact pack slices, no leftover unindexed sounds.\nPB.index = '+json.dumps(new_index,separators=(',',':'))+';\ndelete PB.lines.b_end;\n';p.write_text(s)
(rights/'release-asset-register.json').write_text(json.dumps(reg,indent=2,ensure_ascii=False));
with (rights/'release-asset-register.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['id','pack','offset','bytes','sha256','status_or_class','source_manifest']);w.writerows([n,r['pack'],r['offset'],r['bytes'],r['sha256'],r.get('class',r.get('status')),r.get('source_manifest',r.get('generator',''))] for n,r in reg.items())
print('indexed',len(seen),'replacements',len(repl),'new voices',len(newvoice),'unindexed legacy bytes removed',removed)
