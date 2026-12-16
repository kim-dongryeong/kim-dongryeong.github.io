// Print-resolution PNG export without a giant canvas.
// Browsers cap canvas size (iOS Safari: about 16.7 million pixels, less than an A3 sheet at 300 dpi),
// so the sheet is drawn in horizontal strips and streamed through the browser's built-in zlib
// (CompressionStream) into a hand-written PNG file that also records the print resolution (pHYs chunk).

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(parts: Uint8Array[]): number {
  let c = 0xffffffff;
  for (const p of parts) for (let i = 0; i < p.length; i++) c = CRC_TABLE[(c ^ p[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array[] {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length);
  const t = new TextEncoder().encode(type);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32([t, data]));
  return [len, t, data, crc];
}

export const canStream = typeof (globalThis as any).CompressionStream === 'function';

export interface StripRenderer {
  (ctx: CanvasRenderingContext2D, offsetY: number, stripH: number): void;
}

export async function exportPng(
  width: number,
  height: number,
  dpi: number,
  render: StripRenderer,
  onProgress: (f: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (!canStream) return fallback(width, height, render, onProgress);
  const stripH = Math.max(16, Math.min(height, Math.floor(3_000_000 / width)));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = stripH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  const cs = new (globalThis as any).CompressionStream('deflate') as CompressionStream; // zlib format, as PNG requires
  const writer = cs.writable.getWriter();
  const compressed = new Response(cs.readable).arrayBuffer();
  const rowBytes = width * 3 + 1;

  for (let y = 0; y < height; y += stripH) {
    if (signal?.aborted) { writer.abort(); throw new DOMException('aborted', 'AbortError'); }
    const h = Math.min(stripH, height - y);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, stripH);
    render(ctx, y, h);
    const px = ctx.getImageData(0, 0, width, h).data;
    const out = new Uint8Array(rowBytes * h);
    for (let r = 0; r < h; r++) {
      let o = r * rowBytes;
      const s0 = r * width * 4;
      out[o++] = 1; // filter type 1 (Sub): store each byte as the difference from the pixel to its left
      out[o++] = px[s0]; out[o++] = px[s0 + 1]; out[o++] = px[s0 + 2];
      for (let x = 1; x < width; x++) {
        const s = s0 + x * 4;
        out[o++] = (px[s] - px[s - 4]) & 255;
        out[o++] = (px[s + 1] - px[s - 3]) & 255;
        out[o++] = (px[s + 2] - px[s - 2]) & 255;
      }
    }
    await writer.write(out);
    onProgress(Math.min(1, (y + h) / height) * 0.97);
    await new Promise((r) => setTimeout(r, 0));
  }
  await writer.close();
  const idat = new Uint8Array(await compressed);

  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width); dv.setUint32(4, height);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const phys = new Uint8Array(9);
  const ppm = Math.round(dpi / 0.0254);
  new DataView(phys.buffer).setUint32(0, ppm); new DataView(phys.buffer).setUint32(4, ppm); phys[8] = 1;
  const text = new TextEncoder().encode('Software\0Seed Studio (generative poster demo)');
  const parts: Uint8Array[] = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    ...chunk('IHDR', ihdr), ...chunk('pHYs', phys), ...chunk('tEXt', text), ...chunk('IDAT', idat), ...chunk('IEND', new Uint8Array(0)),
  ];
  onProgress(1);
  return new Blob(parts as BlobPart[], { type: 'image/png' });
}

async function fallback(width: number, height: number, render: StripRenderer, onProgress: (f: number) => void): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d')!;
  onProgress(0.2);
  await new Promise((r) => setTimeout(r, 30));
  render(ctx, 0, height);
  onProgress(0.8);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'));
}
