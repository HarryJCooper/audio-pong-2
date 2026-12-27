/* Live voice, in both directions. Speech travels as 16 kHz mu-law, a tenth of a second at a time. */
const RATE = 16000, FRAME = 1600;
const enc = x => { x = Math.max(-1, Math.min(1, x)); const s = x < 0 ? 0 : 128, y = Math.log1p(255 * Math.abs(x)) / Math.log(256); return s | Math.round(y * 127); };
const DEC = Float32Array.from({ length: 256 }, (_, b) => { const y = (b & 127) / 127, v = (Math.pow(256, y) - 1) / 255; return b & 128 ? v : -v; });

/* microphone in, packets out. Sends only while somebody is actually talking */
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.f = new Uint8Array(FRAME); this.n = 0; this.pos = 0; this.acc = 0; this.cnt = 0; this.sum = 0; this.floor = .004; this.hold = 0; this.prev = null; this.seq = 0;
    this.enabled = true;
    this.port.onmessage=({data})=>{
      if(!data?.reset) return;
      this.enabled=!!data.enabled;
      this.n=this.pos=this.acc=this.cnt=this.sum=this.hold=0;
      this.f.fill(0);
      this.prev=null;
      this.port.postMessage({ready:data.reset});
    };
  }
  process(inputs) {
    if(!this.enabled) return true;
    const x = inputs[0][0]; if (!x) return true; const step = RATE / sampleRate;
    for (let i = 0; i < x.length; i++) {
      this.acc += x[i]; this.cnt++; this.pos += step;
      if (this.pos >= 1) { this.pos -= 1; const v = this.acc / this.cnt; this.acc = 0; this.cnt = 0; this.sum += v * v; this.f[this.n++] = enc(v); if (this.n === FRAME) this.flush(); }
    }
    return true;
  }
  flush() {
    const rms = Math.sqrt(this.sum / FRAME), loud = rms > Math.max(.006, this.floor * 2.6);
    this.floor = Math.min(.012, rms < this.floor ? this.floor * .7 + rms * .3 : this.floor * 1.015 + 1e-6);
    const was = this.hold > 0; this.hold = loud ? 5 : this.hold - 1;
    if (loud && !was && this.prev) this.post(this.prev);                 // the breath before the first word
    if (this.hold > 0) this.post(this.f);
    this.prev = this.f.slice(); this.port.postMessage({ rms, on: this.hold > 0 }); this.n = 0; this.sum = 0;
  }
  post(f) { const p = new Uint8Array(FRAME + 1); p[0] = this.seq++ & 255; p.set(f, 1); this.port.postMessage(p.buffer, [p.buffer]); }
}
/* packets in, a steady voice out. Waits a moment before starting, so a late packet is not a hole */
class Ear extends AudioWorkletProcessor {
  constructor() { super(); this.q = new Float32Array(RATE * 2); this.w = 0; this.r = 0; this.on = false; this.g = 0; this.idle = 0; this.last = 0; this.port.onmessage = e => {
      if(e.data?.reset) {
        this.w=this.r=this.g=this.idle=this.last=0;
        this.on=false;
        this.q.fill(0);
      } else this.take(new Uint8Array(e.data));
    };
  }
  take(p) { const N = this.q.length; if (this.w - this.r + p.length > RATE * .7) this.r = Math.max(this.r, this.w - RATE * .15); for (let i = 1; i < p.length; i++) this.q[this.w++ % N] = DEC[p[i]]; this.idle = 0; }
  process(_, outputs) {
    const y = outputs[0][0], N = this.q.length, step = RATE / sampleRate, have = this.w - this.r; this.idle += y.length / sampleRate;
    if (!this.on && (have > RATE * .16 || have > 0 && this.idle > .25)) { this.on = true; this.port.postMessage(1); }
    for (let i = 0; i < y.length; i++) {
      if (this.on && this.w - this.r > 2) { const a = Math.floor(this.r), f = this.r - a; this.last = this.q[a % N] * (1 - f) + this.q[(a + 1) % N] * f; this.r += step; this.g += (1 - this.g) * .01; }
      else { if (this.on) { this.on = false; this.port.postMessage(0); } this.g *= .99; }
      y[i] = this.last * this.g;
    }
    return true;
  }
}
registerProcessor('mic', Mic); registerProcessor('ear', Ear);
