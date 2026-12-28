"""Joins the touch and pause lines into audio/reader.mp3, lists them in data.js and records their rights.
usage: pack_reader.py <folder of finished wavs, <id>.wav>
A line with no recording is left out, and the device's own voice says it instead. Safe to run again."""
import sys,os,json,subprocess,hashlib,csv,numpy as np
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));R=H+'/site/';sys.path.insert(0,H+'/voices');from readerlines import N
D=sys.argv[1];out=b'';idx={};miss=[]
def level(f):
    """These are read one after another and joined to older lines, so each is brought to the older lines' middle loudness, measured on the speech alone."""
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','24000','-f','f32le','-'],check=True,capture_output=True).stdout,'<f4').astype(float)
    X=np.fft.rfft(x);q=np.maximum(np.fft.rfftfreq(len(x),1/24000),1)**2
    y=np.fft.irfft(X*1.2589*12194**2*q**2/((q+20.6**2)*np.sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2)),len(x));n=len(y)//480*480
    p=(y[:n].reshape(-1,480)**2).mean(1);g=10**(-(10*np.log10(p[p>p.max()/100].mean())+22.9)/20);return (x*min(g,.95/max(abs(x)))).astype('<f4').tobytes()
for k in N:
    f=os.path.join(D,k+'.wav')
    if not os.path.exists(f):miss.append(k);continue
    d=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-ac','1','-ar','24000','-b:a','40k','-write_xing','1','-id3v2_version','0','-map_metadata','-1','-f','mp3','-'],input=level(f),check=True,capture_output=True).stdout
    idx[k]=[len(out),len(d)];out+=d
if not idx:sys.exit('no recordings found in '+D)
open(R+'audio/reader.mp3','wb').write(out);M='\n// ---- touch controls and the pause page, sounds/pack_reader.py\n'
s=open(R+'data.js').read().split(M)[0].rstrip('\n')+'\n'
s+=M+'Object.assign(PB.lines, '+json.dumps({k:list(N[k]) for k in idx},ensure_ascii=False)+');\nPB.index.reader = '+json.dumps(idx)+';\n'
open(R+'data.js','w').write(s)
p=R+'rights/release-asset-register.json';reg={k:v for k,v in json.load(open(p)).items() if not k.startswith('rd_')}
c=R+'rights/release-asset-register.csv';rows=[r for r in csv.reader(open(c)) if r and not r[0].startswith('rd_')];K='original Qwen VoiceDesign dialogue'
for k,(a,l) in idx.items():
    h=hashlib.sha256(out[a:a+l]).hexdigest()
    reg[k]={'class':K,'voice_model':'mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-4bit','model_license':'Apache-2.0','role':N[k][0],'text':N[k][1],'id':k,'pack':'audio/reader.mp3','offset':a,'bytes':l,'sha256':h}
    rows.append([k,'audio/reader.mp3',a,l,h,K,''])
json.dump(reg,open(p,'w'),indent=1);csv.writer(open(c,'w'),lineterminator='\n').writerows(rows)
print(len(idx),'lines',len(out)//1024,'KB; not recorded:',miss)
