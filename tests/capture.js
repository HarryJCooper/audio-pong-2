/* Put in the page before the game loads. Hands everything the game plays to chunk(), as 48 kHz stereo floats.
   capAt is the audio clock at the first of them. */
{
  const A=window.AudioContext;window.AudioContext=class extends A{constructor(o){super({...o,sampleRate:48000});}};
  const conn=AudioNode.prototype.connect;let on=0;
  AudioNode.prototype.connect=function(d,...a){
    const r=conn.call(this,d,...a);
    if(!on&&d instanceof AudioDestinationNode&&this instanceof WaveShaperNode){
      on=1;const c=this.context,node=this;
      const code=`registerProcessor('cap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(48000);this.n=0}process([i]){const l=i[0],r=i[1]||l;if(!this.n)this.t=currentTime;for(let k=0;k<128;k++){this.b[this.n++]=l?l[k]:0;this.b[this.n++]=r?r[k]:0}if(this.n>=48000){this.port.postMessage(this.b);this.b=new Float32Array(48000);this.n=0}if(!this.s){this.s=1;this.port.postMessage(currentTime)}return true}})`;
      window.capReady=c.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'application/javascript'}))).then(()=>{
        const w=new AudioWorkletNode(c,'cap',{outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'}),z=c.createGain();z.gain.value=0;
        conn.call(node,w);conn.call(w,z);conn.call(z,c.destination);
        w.port.onmessage=({data})=>{if(typeof data==='number'){window.capAt=data;return;}const y=new Uint8Array(data.buffer);let s='';for(let i=0;i<y.length;i+=8192)s+=String.fromCharCode(...y.subarray(i,i+8192));chunk(btoa(s));};
      });
    }
    return r;
  };
}
