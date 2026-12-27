import json,pathlib,hashlib,csv,zipfile,struct,subprocess,concurrent.futures,collections
S=pathlib.Path('/tmp/pong2-review-20261226'); A=pathlib.Path.home()/'Code/audio-pong-2-commercial-audit'; W=pathlib.Path('/tmp/pong2-audit-work'); Z=pathlib.Path.home()/'Downloads/pitch-black-audio-pong-2.zip'; ix=json.load(open(A/'evidence/index-snapshot.json')); h=lambda b:hashlib.sha256(b).hexdigest(); files={}; allassets={}; gap_report={};
with zipfile.ZipFile(Z) as z:
 for n in z.namelist():
  if n.endswith('/'):continue
  data=z.read(n); f=S/n; assert f.is_file() and f.read_bytes()==data,n
  files[n]={'bytes':len(data),'sha256':h(data)}
for pack,entries in ix['index'].items():
 path=f'audio/{pack}.mp3'; b=(S/path).read_bytes(); ordered=sorted(entries.items(),key=lambda kv:kv[1][0]); end=0; gaps=[]; overlaps=[]
 for n,(a,l) in ordered:
  assert n not in allassets,n
  assert a>=0 and l>0 and a+l<=len(b),n
  if a>end:gaps.append([end,a])
  if a<end:overlaps.append([a,end])
  end=max(end,a+l); clip=b[a:a+l]; (W/'clips'/f'{n}.mp3').write_bytes(clip)
  item={'id':n,'pack':path,'offset':a,'bytes':l,'sha256':h(clip),'has_dialogue':n in ix['lines'],'speaker':ix['lines'].get(n,[None,None])[0],'spoken_text':ix['lines'].get(n,[None,None])[1]}; allassets[n]=item
 if end<len(b):gaps.append([end,len(b)])
 gap_report[path]={'indexed_count':len(entries),'pack_bytes':len(b),'covered_bytes':len(b)-sum(y-x for x,y in gaps),'gaps':gaps,'overlaps':overlaps}
assert set(ix['lines'])<=set(allassets); assert len(allassets)==727
# Actual voice timeline duration inferred from decoded PCM, not metadata; same procedure for all clips.
def dec(n):
 p=W/'clips'/f'{n}.mp3'; proc=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-ac','1','-ar','8000','-f','f32le','-'],capture_output=True)
 return n,{'decoded_samples_8k':len(proc.stdout)//4,'duration_seconds':round(len(proc.stdout)/32000,6),'decode_ok':proc.returncode==0 and len(proc.stdout)>0,'decode_error':proc.stderr.decode(errors='replace')[:200]}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
 for n,rec in ex.map(dec,allassets):allassets[n].update(rec)
(A/'evidence/build-manifest.json').write_text(json.dumps({'zip_name':Z.name,'zip_sha256':h(Z.read_bytes()),'files':files,'index_packs':gap_report,'index_count':len(allassets),'voices':sum(x['has_dialogue'] for x in allassets.values()),'nonvoices':sum(not x['has_dialogue'] for x in allassets.values()),'unindexed_files':[n for n in files if n.startswith('audio/') and n not in gap_report]},indent=2));
(A/'evidence/raw-register.json').write_text(json.dumps(allassets,indent=2));print('indexed',len(allassets),'decode_ok',sum(x['decode_ok'] for x in allassets.values()),'gaps/overlaps', {k:(v['gaps'],v['overlaps']) for k,v in gap_report.items() if v['gaps'] or v['overlaps']});print('unique slices',len({x['sha256'] for x in allassets.values()}))
