"""Adds the online clips to the rights register."""
import json,hashlib,csv,re,sys,os
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R=H+'/site/'; sys.path.insert(0,H+'/voices'); from newlines import N
idx=json.loads(re.search(r'PB\.index\.online = (\{.*\});',open(R+'data.js').read()).group(1)); b=open(R+'audio/online.mp3','rb').read()
p=R+'rights/release-asset-register.json'; reg=json.load(open(p)); c=R+'rights/release-asset-register.csv'; rows=[r for r in csv.reader(open(c)) if r and r[0] not in N]
for k,(a,l) in idx.items():
    h=hashlib.sha256(b[a:a+l]).hexdigest(); reg[k]={'class':'original Qwen VoiceDesign dialogue','voice_model':'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit','model_license':'Apache-2.0','role':N[k][0],'text':N[k][1],'id':k,'pack':'audio/online.mp3','offset':a,'bytes':l,'sha256':h}
    rows.append([k,'audio/online.mp3',a,l,h,'original Qwen VoiceDesign dialogue',''])
json.dump(reg,open(p,'w'),indent=1); csv.writer(open(c,'w'),lineterminator='\n').writerows(rows); print(len(reg))
