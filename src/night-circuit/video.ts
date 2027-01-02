// Records the circuit and its sound as a video file, in real time, inside the browser.
import { LOOK, lookFont, Ring } from './ring';
import type { Engine } from './engine';
import { TRACKS, type Program } from './lang';
import { LAMP, readLine } from './model';
import { t } from './i18n';

export type Shape = 'tall' | 'square' | 'wide';
const SIZE: Record<Shape, [number, number]> = { tall: [1080, 1920], square: [1080, 1080], wide: [1920, 1080] };
export const videoType = () => (typeof MediaRecorder === 'undefined' ? '' : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '');

export function paintFrame(g: CanvasRenderingContext2D, W: number, H: number, ring: Ring, o: { title: string; tempo: number; prog: Program | null; dt: number; time: number }) {
  const sky = g.createLinearGradient(0, 0, 0, H);
  const v = LOOK.video;
  v.sky.forEach((c, i) => sky.addColorStop([0, 0.55, 1][i], c));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  v.glow.forEach((c, i) => {
    const x = W * (i ? 0.95 : 0.1), l = g.createRadialGradient(x, 0, 0, x, 0, Math.max(W, H) * 0.6);
    l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  });
  const wide = W > H, m = Math.min(W, H) * 0.07;
  const R = wide ? H * 0.43 : W * (H > W ? 0.45 : 0.36);
  const cx = wide ? W - H * 0.5 : W / 2, cy = wide ? H / 2 : H > W ? H * 0.44 : H * 0.5;
  ring.draw(g, cx, cy, R, o.dt, { time: o.time });
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = v.title;
  const fs = H > W ? 88 : 60;
  g.font = lookFont(fs);
  let size = fs; const maxW = (wide ? W - H : W - m * 2);
  const title = o.title || 'Night Circuit';
  while (g.measureText(title).width > maxW && size > 24) { size -= 4; g.font = lookFont(size); }
  g.fillText(title, m, H > W ? H * 0.115 : m + fs * 0.8);
  g.font = `500 ${H > W ? 38 : 28}px ui-monospace, Menlo, monospace`; g.fillStyle = v.sub;
  g.fillText(`${Math.round(o.tempo)} BPM  ${o.prog?.scaleName ?? ''}`, m, (H > W ? H * 0.115 : m + fs * 0.8) + (H > W ? 62 : 44));
  // the code that makes this sound
  if (H > W || wide) {
    const lines = o.prog ? TRACKS.flatMap((k) => { const l = readLine(o.prog!.source, k); return l ? [{ k, text: l.body.split('|')[0].trim() }] : []; }).slice(0, 7) : [];
    const lh = wide ? 42 : 50, y0 = wide ? H - m - 70 - lines.length * lh : H * 0.745;
    g.font = `500 ${wide ? 26 : 33}px ui-monospace, Menlo, monospace`;
    const cw = g.measureText('x').width, max = Math.floor(maxW / cw);
    lines.forEach((l, i) => {
      g.fillStyle = LAMP[l.k]; g.fillText(l.k, m, y0 + i * lh);
      g.fillStyle = v.code; const s = l.text; g.fillText(s.length > max - 7 ? s.slice(0, max - 8) + '…' : s, m + cw * 7, y0 + i * lh);
    });
  }
  g.fillStyle = v.link; g.font = lookFont(H > W ? 36 : 26);
  g.fillText('kimdongryeong.kr/night-circuit', m, H - m);
}

export async function makeVideo(o: { engine: Engine; prog: () => Program | null; bars: number; shape: Shape; title: string; onProgress: (v: number) => void; flashes: (fn: (tr: (typeof TRACKS)[number]) => void) => () => void }): Promise<{ blob: Blob; ext: string }> {
  const type = videoType();
  if (!type || !o.engine.recDest) throw new Error(t`이 브라우저는 영상 녹화를 지원하지 않아요. Chrome이나 Safari 최신 버전에서 열어 주세요.`);
  const [W, H] = SIZE[o.shape];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, ring = new Ring(), e = o.engine;
  const off = o.flashes((k) => ring.flash(k));
  const stream = cv.captureStream(30);
  for (const a of e.recDest!.stream.getAudioTracks()) stream.addTrack(a);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 9_000_000, audioBitsPerSecond: 192_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data); };
  const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });
  const now = () => e.ctx.currentTime - ((e.ctx as AudioContext).outputLatency || 0);
  const start = (Math.floor(e.stepAt(e.ctx.currentTime) / 16) + 1) * 16, end = start + o.bars * 16;
  let last = performance.now(), on = false;
  await new Promise<void>((res, rej) => {
    const tick = (time: number) => {
      if (!e.running) { rej(new Error(t`재생을 멈춰서 영상 만들기도 멈췄어요.`)); return; }
      const pos = e.stepAt(now());
      ring.prog = o.prog(); ring.pos = Math.max(0, pos);
      paintFrame(g, W, H, ring, { title: o.title, tempo: e.tempo, prog: ring.prog, dt: Math.min(0.1, (time - last) / 1000), time });
      last = time;
      if (!on && pos >= start - 0.4) { rec.start(500); on = true; }
      o.onProgress(Math.max(0, Math.min(1, (pos - start) / (end - start))));
      if (pos >= end) res(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).finally(() => { off(); if (rec.state !== 'inactive') rec.stop(); });
  await stopped;
  stream.getVideoTracks().forEach((x) => x.stop());
  return { blob: new Blob(chunks, { type }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
}
