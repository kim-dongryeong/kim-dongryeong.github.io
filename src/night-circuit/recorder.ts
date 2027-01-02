// Records the finished sound (the master, without clicks) as a WAV file.
//
// An AudioWorklet copies every sample on the audio thread, so a busy page cannot make holes: blocks only wait in line.
// They are written as 16 or 24-bit numbers and handed to the browser as Blob parts every few seconds. Large blobs are
// kept on disk by the browser, so a long set does not fill the memory. A WAV file can hold 4 GB and no more.

export type Bits = 16 | 24;
const LIMIT = 0xffffffff - 65536;
const PART = 3 << 20;

const WORKLET = `registerProcessor('nc-rec',class extends AudioWorkletProcessor{
constructor(){super();this.make();this.at=-1;this.on=true;this.port.onmessage=()=>{this.flush();this.on=false;this.port.postMessage(null)}}
make(){this.n=0;this.l=new Float32Array(4096);this.r=new Float32Array(4096)}
flush(){if(!this.n)return;const l=this.l.slice(0,this.n),r=this.r.slice(0,this.n);this.n=0;this.port.postMessage([l,r],[l.buffer,r.buffer])}
process(ins){if(!this.on)return false;const a=ins[0][0],b=ins[0][1]||a;
if(this.at<0)this.at=currentFrame;
if(currentFrame>this.at){this.flush();this.port.postMessage(currentFrame-this.at);this.at=currentFrame}
this.at+=128;
if(a){this.l.set(a,this.n);this.r.set(b,this.n)}else{this.l.fill(0,this.n,this.n+128);this.r.fill(0,this.n,this.n+128)}
this.n+=a?a.length:128;if(this.n>=4096)this.flush();return true}})`;
const loaded = new WeakMap<BaseAudioContext, Promise<void>>();

export const canRecordWav = (ctx: BaseAudioContext) => !!ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined';
/** longest take in seconds */
export const longest = (sampleRate: number, bits: Bits) => LIMIT / (sampleRate * 2 * (bits / 8));

export class WavRecorder {
  frames = 0;
  skipped = 0;
  private parts: Blob[] = [];
  private loose: Uint8Array<ArrayBuffer>[] = [];
  private looseBytes = 0;
  private bytes = 0;
  private ended: (() => void) | null = null;
  private full = false;

  private constructor(private ctx: AudioContext, private src: AudioNode, private node: AudioWorkletNode, readonly bits: Bits, onFull: () => void) {
    node.port.onmessage = (m) => {
      if (m.data === null) { this.ended?.(); return; }
      if (this.full) return;
      // blocks the sound system itself skipped become silence, so the length stays true
      if (typeof m.data === 'number') this.skipped += m.data;
      const [l, r] = typeof m.data === 'number' ? [new Float32Array(m.data), new Float32Array(m.data)] : m.data as Float32Array[];
      this.add(bits === 24 ? pack24(l, r) : pack16(l, r));
      this.frames += l.length;
      if (this.bytes > LIMIT - 65536) { this.full = true; onFull(); }
    };
    src.connect(node);
    // a node is only run while it leads to the speakers; it puts out silence
    node.connect(ctx.destination);
  }
  static async start(ctx: AudioContext, src: AudioNode, bits: Bits, onFull: () => void): Promise<WavRecorder> {
    let p = loaded.get(ctx);
    if (!p) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      p = ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      p.catch(() => loaded.delete(ctx));
      loaded.set(ctx, p);
    }
    await p;
    return new WavRecorder(ctx, src, new AudioWorkletNode(ctx, 'nc-rec', { channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2] }), bits, onFull);
  }
  /** length of what was recorded, counted in samples */
  get seconds() { return this.frames / this.ctx.sampleRate; }

  private add(b: Uint8Array<ArrayBuffer>) {
    this.loose.push(b); this.looseBytes += b.length; this.bytes += b.length;
    if (this.looseBytes >= PART) { this.parts.push(new Blob(this.loose)); this.loose = []; this.looseBytes = 0; }
  }
  async stop(): Promise<Blob> {
    await new Promise<void>((done) => { this.ended = done; this.node.port.postMessage(0); setTimeout(done, 1500); });
    this.src.disconnect(this.node); this.node.disconnect(); this.node.port.onmessage = null;
    return new Blob([header(this.bytes, this.ctx.sampleRate, this.bits), ...this.parts, ...this.loose], { type: 'audio/wav' });
  }
}

function pack24(l: Float32Array, r: Float32Array) {
  const o = new Uint8Array(l.length * 6);
  for (let i = 0, k = 0; i < l.length; i++) for (const c of [l, r]) {
    const v = Math.round(Math.max(-1, Math.min(1, c[i])) * 8388607);
    o[k++] = v; o[k++] = v >> 8; o[k++] = v >> 16;
  }
  return o;
}
function pack16(l: Float32Array, r: Float32Array) {
  const o = new Int16Array(l.length * 2);
  // a trace of noise, smaller than one step, keeps quiet endings from turning gritty
  for (let i = 0, k = 0; i < l.length; i++) for (const c of [l, r]) o[k++] = Math.max(-32768, Math.min(32767, Math.round(c[i] * 32767 + Math.random() - Math.random())));
  return new Uint8Array(o.buffer);
}
function header(bytes: number, rate: number, bits: Bits) {
  const d = new DataView(new ArrayBuffer(44)), w = bits / 8;
  const str = (at: number, s: string) => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)));
  str(0, 'RIFF'); d.setUint32(4, 36 + bytes, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true);
  d.setUint32(24, rate, true); d.setUint32(28, rate * 2 * w, true); d.setUint16(32, 2 * w, true); d.setUint16(34, bits, true); str(36, 'data'); d.setUint32(40, bytes, true);
  return d.buffer;
}
