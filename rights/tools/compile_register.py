import json,hashlib,pathlib,csv,collections
P=pathlib.Path(__file__).resolve().parents[1]; E=P/'evidence'; J=lambda n:json.load(open(E/n))
R=J('raw-register.json'); match=J('sfx-aligned-matches.json'); vc=J('voice-correlations.json'); vs=J('voice-spectral-matches.json')
source=E/'original-sfx.py'; gh=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
G=pathlib.Path('/tmp/pb2-commercial-audit/package/public/sounds'); mp=J('more-sounds.json')
trees={k:{i['path']:i['sha'] for i in J(k+'-tree.json')['tree']} for k in ('moodist','sonic-pi')}
D={}
def put(ids,line,g='',s='',m='',synth=False,voice='',special=''):
 for id in ids.split():
  assert id not in D,id
  D[id]={'line':line,'G':g.split(),'S':s.split(),'M':m.split(),'synthesis':synth,'voice':voice,'special':special}
put(' '.join('b_'+x for x in 'sch far mau sla don meg sis off dir mum emp wal end fake'.split()),'31–45',synth=True)
put('spark roll squeak','46–50',synth=True)
put('swoosh','51','opengameart/whoosh-4');put('swoosh2','51','opengameart/whoosh-2')
for i in range(3):put('thud'+str(i),'53',f'impact-sounds/impactPlank_medium_00{i} impact-sounds/impactWood_heavy_00{i}')
put('sock','54','opengameart/squish-3 impact-sounds/impactSoft_heavy_002')
put('smash','52,55','impact-sounds/impactPlank_medium_001 sci-fi-sounds/explosionCrunch_002 impact-sounds/impactPunch_heavy_001','perc_impact2')
put('twack','56','impact-sounds/impactPlank_medium_003 impact-sounds/impactWood_medium_001')
put('twacks','57','impact-sounds/impactPlank_medium_003 impact-sounds/impactMetal_medium_001 opengameart/whip-1')
put('wallk','58','impact-sounds/impactTin_medium_001 impact-sounds/impactGeneric_light_002')
put('bump','59','impact-sounds/impactSoft_heavy_001 rpg-audio/creak1')
put('up down','60–64',synth=True)
for i in range(1,4):put('baa'+str(i),'66',f'opengameart/sheep-{i}')
put('butter','67','opengameart/squish-1 opengameart/squish-5')
put('coin','67','digital-audio/threeTone1 rpg-audio/handleCoins digital-audio/powerUp11')
put('gearup','68','opengameart/wrench-1 impact-sounds/impactMetal_medium_002 digital-audio/phaserUp3')
put('geardn','68','opengameart/wrench-2 impact-sounds/impactMetal_medium_002 digital-audio/phaserDown3')
legs=' '.join(f'impact-sounds/impactWood_light_00{i}' for i in range(5))
put('legs','69–71',legs);put('rattle','69–71',legs+' opengameart/hiss-1')
put('bell','72','impact-sounds/impactBell_heavy_000',synth=True)
put('whistle','73','opengameart/steam_whistle-1',synth=True)
put('rustle','73','opengameart/zipper-1 opengameart/paper-2 rpg-audio/handleSmallLeather')
put('poof','74','opengameart/pop-3')
put('suits','74','opengameart/pop-1 opengameart/pop-2 opengameart/typing-1')
put('trumpet','75','freesound/trumpet-1 freesound/trumpet-2')
put('hooves','75',m='animals/horse-gallop')
put('neigh','75','opengameart/horse-1')
for i in range(3):put('honk'+str(i),'77–78',f'freesound/duck-{i+1} opengameart/bicycle_horn-1')
put('flap','79','opengameart/wing_flap-1 opengameart/wing_flap-2')
put('wah','81–84',synth=True);put('brown','84',s='misc_cineboom',synth=True)
put('slowdn slowup','85',synth=True)
put('gulp','86','opengameart/drink-1')
put('crate','86','impact-sounds/impactWood_medium_003 opengameart/twig_snap-1 digital-audio/powerUp4')
put('jingle','87',synth=True)
put('fury','88','digital-audio/powerUp7 freesound/lighter-2 sci-fi-sounds/thrusterFire_001')
for k,p in [('heart','opengameart/heartbeat-1'),('step','rpg-audio/footstep05'),('stepm','impact-sounds/footstep_wood_002')]:put(k,'89',p)
for n,p in zip('move ok back no till doorb door cat gavel drumroll flush crash crunch stamp scream burp chick hit0'.split(),'interface-sounds/select_002 interface-sounds/confirmation_002 interface-sounds/back_002 interface-sounds/error_004 opengameart/cash-1 opengameart/doorbell-1 rpg-audio/doorOpen_1 opengameart/cat-2 freesound/gavel-1 opengameart/drumroll-1 opengameart/toilet_flush-1 opengameart/car_crash-1 opengameart/eat-2 rpg-audio/bookClose opengameart/scream-1 freesound/burp-2 freesound/chicken-2 impact-sounds/impactPunch_heavy_003'.split()):put(n,'91',p)
for i in (1,5):put('whoosh'+str(i),'92',f'opengameart/whoosh-{i}')
for i in range(3):put('brick'+str(i),'93',f'impact-sounds/impactMining_00{i} opengameart/ground_slam-{i+1}')
put('note0 note1 note2 note3 note4','94',synth=True);put('hum','95',synth=True)
for n,j in zip('jwin jlose jtro jin jins jshop'.split(),'SAX07 SAX05 PIZZI10 HIT11 PIZZI03 STEEL07'.split()):put(n,'96','music-jingles/jingles_'+j)
put('b_cln scream2','98–102',voice='wav/v/e1.wav',special='derived emperor voice; original WAV revision not verified')
for k,paths in {
'far':'animals/cows animals/chickens nature/wind-in-trees','mau':'places/cafe things/boiling-water','sla':'places/crowded-bar','don':'places/construction-site things/tuning-radio','meg':'nature/droplets transport/submarine','sis':'places/church nature/howling-wind','off':'rain/rain-on-umbrella urban/traffic','dir':'places/office places/laboratory','mum':'rain/rain-on-window things/clock','emp':'nature/campfire urban/crowd','cln':'urban/crowd urban/fireworks','wal':'places/construction-site nature/wind-in-trees','vent':'transport/airplane things/ceiling-fan','end':'places/subway-station nature/wind-in-trees','shop':'things/clock animals/cat-purring','sch':'animals/birds nature/wind-in-trees'}.items():
 put('a_'+k,'103–113',g=' '.join('digital-audio/'+s for s in 'laser3 powerUp4 zap1 pepSound3 twoTone1 phaserUp4 highUp'.split()) if k=='sla' else '',m=paths)
for k,s,g in [
('menu','bd_haus sn_dolf hat_snap drum_cowbell',''),('far','bd_haus sn_dolf','freesound/chicken-2 opengameart/cow-1'),('mau','drum_cymbal_soft','freesound/porcelain-2'),('sla','bd_haus sn_dolf hat_snap',''),('don','bd_haus sn_dolf','opengameart/hammer-2'),('meg','tabla_te1 bd_haus','opengameart/squish-2'),('sis','bd_haus sn_dolf','opengameart/bell-2'),('off','drum_snare_soft bd_haus',''),('dir','elec_tick','opengameart/typewriter-4'),('mum','','opengameart/clock_tick-3'),('emp','drum_heavy_kick drum_snare_hard',''),('cln','bd_haus sn_dolf drum_splash_hard drum_cowbell',''),('shop','elec_wood','')]:put('u_'+k,'114–165',g,s,synth=True)
for n in 'aww boo cheer laugh ooh'.split():put('c_'+n,'166–178',g='opengameart/applause-1' if n=='cheer' else '',voice='Kokoro v1.0 ONNX stock af/am/bf/bm voice vectors',special='exact stock embeddings provenance not established')
assert set(D)==set(k for k,v in R.items() if not v['has_dialogue'])|{'b_end'},(set(D)-set(R),set(k for k,v in R.items() if not v['has_dialogue'])-set(D))
def dep(kind,n):
 if kind=='G':
  file=n+'.mp3'; p=G/file
  origin=None
  if n.startswith(('opengameart/','freesound/')):
   nm=n.split('/')[1]; a,seq=nm.rsplit('-',1)
   try:origin=mp[a][int(seq)-1]
   except (KeyError,IndexError,ValueError):pass
  return {'source':'game-sound-effects 0.2.6','path':file,'sha256':gh(p) if p.exists() else None,'catalog_original':origin,'license':'CC0 per package audio README; catalog upstream path where listed'}
 if kind=='S':
  path='etc/samples/'+n+'.flac';return {'source':'Sonic Pi','path':path,'reference_git_blob_sha1':trees['sonic-pi'].get(path),'license':'CC0 per etc/samples/README.md; current reference, shipped source revision not pinned'}
 path='public/sounds/'+n+'.mp3';return {'source':'Moodist','path':path,'reference_git_blob_sha1':trees['moodist'].get(path),'license':'CC0 or Pixabay Content License per aggregate README; per-file evidence unavailable'}
register={}
for k,r in R.items():
 o=r.copy()
 if k in D:
  z=D[k];o['generator']='original-sfx.py lines '+z['line'];o['generator_sha256']=gh(source);o['synthesis']=z['synthesis'];o['dependencies']=[dep(t,n) for t in ('G','S','M') for n in z[t]];o['voice_source']=z['voice'];o['note']=z['special'];o['waveform_corrob']=match.get(k)
  if z['M']:o['status']='REPLACE_OR_VERIFY_MOODIST'
  elif z['voice'].startswith('Kokoro'):o['status']='REPLACE_OR_VERIFY_STOCK_VOICE'
  elif z['voice']:o['status']='REGENERATE_VERIFIED_E1'
  elif k=='b_end':o['status']='KEEP_BEEP_RESTORE_DIALOGUE_ID';o['note']='index name collision with Colin speech; synthesized beep actually stored'
  elif z['G'] or z['S']:o['status']='RETAIN_CC0_RECIPE'
  else:o['status']='RETAIN_ORIGINAL_SYNTHESIS'
 else:
  c=vc[k];v=vs.get(k,{});best=c['best']; high=best['minimum_score']>=.92 and best['offset_span_samples']<=80
  o['status']='RETAIN_BESPOKE_QWEN';o['voice_source']='Qwen3-TTS VoiceDesign, MLX pinned snapshot 5c390979e4b93af5f2932f90742ca99c7dd04687';o['model_license']='Apache-2.0';o['voice_evidence']={'prompt':c['source_prompt'],'speaker_match':c['speaker_match'],'text_match':c['text_match'],'raw_waveform_high_confidence':high,'raw_candidates':c['all'],'spectral_candidates':v}
  o['note']='Source prompt/takes match line; exact take not proven for every clip due documented character effects, tempo/pitch, silence edits.'
 register[k]=o
json.dump(register,open(P/'asset-register.json','w'),indent=2)
with open(P/'asset-register.csv','w',newline='') as f:
 w=csv.writer(f);w.writerow(['id','pack','offset','bytes','sha256','duration_seconds','status','generator','voice_source','dependencies','note'])
 for k,d in register.items():w.writerow([d[x] if x in d else '' for x in ['id','pack','offset','bytes','sha256','duration_seconds','status','generator','voice_source']]+[json.dumps(d.get('dependencies',[])),d.get('note','')])
print(collections.Counter(v['status'] for v in register.values()))
for k,v in register.items():
 for s in v.get('dependencies',[]):
  if not (s.get('sha256') or s.get('reference_git_blob_sha1')):print('Missing hash',k,s)
