"""Single echoes that stand out of a room's ring after a hit, like a second hit: when, how loud beside the hit, and how far over what is around them.
     python3 tests/back.py OUT [OUT...]     OUT as tests/spaces-record.cjs wrote it, without the ending. Up to 7 dB is usual"""
import json,sys,numpy as np
from scipy.signal import butter,sosfilt
S=butter(4,[500,8000],'band',fs=48000,output='sos')
for f in sys.argv[1:]:
    d=sosfilt(S,np.fromfile(f+'.f32','f4').reshape(-1,2),axis=0)
    for r in json.load(open(f+'.json')):
        if r['what'] not in('hit','far hit'):continue
        a=int(r['at']*48000);w=(d[max(0,a-33600):a+48000]**2).sum(1);e=np.convolve(w,np.ones(144)/144,'same')[::24];p=int(e.argmax());q=10*np.log10(e[p:p+500]/e[p]+1e-9);o=[]
        for i in range(40,400):
            m=np.median(q[max(20,i-40):i+40]);
            if q[i]==q[max(0,i-10):i+11].max() and q[i]-m>5:o.append(f'{i/2:.0f}ms {q[i]:.0f}dB (+{q[i]-m:.0f})')
        print(f.split('/')[-1],r['id'],r['what'],' '.join(o[:8]))
