// Procedural canvas textures for the product demo. Nothing is loaded from the network.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, NoColorSpace, type Texture } from 'three';

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, g: c.getContext('2d')! };
}

function finish(c: HTMLCanvasElement, srgb: boolean, rx = 1, ry = 1): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Knitted fabric: rows of small interlocking loops. Returns a colour map (subtle) and a bump map (strong). */
export function fabricTextures() {
  const size = 256;
  const { c: cb, g: gb } = canvas(size);
  gb.fillStyle = '#3a3a3a';
  gb.fillRect(0, 0, size, size);
  const cols = 16, rows = 16;
  const cw = size / cols, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const x = k * cw + (r % 2 ? cw / 2 : 0);
      const y = r * rh;
      for (const dx of [0, size]) {
        for (const lean of [-1, 1]) {
          const grd = gb.createLinearGradient(x + dx, y, x + dx, y + rh);
          grd.addColorStop(0, '#9a9a9a');
          grd.addColorStop(0.5, '#f2f2f2');
          grd.addColorStop(1, '#8a8a8a');
          gb.fillStyle = grd;
          gb.beginPath();
          gb.ellipse(x + dx + lean * cw * 0.2, y + rh * 0.55, cw * 0.22, rh * 0.62, lean * 0.45, 0, Math.PI * 2);
          gb.fill();
        }
      }
    }
  }
  // gentle yarn noise
  const img = gb.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  gb.putImageData(img, 0, 0);

  // colour map: compress the bump image into a narrow bright range so it only shades the base colour
  const { c: cc, g: gc } = canvas(size);
  gc.drawImage(cb, 0, 0);
  gc.globalCompositeOperation = 'screen';
  gc.fillStyle = 'rgba(200,200,200,1)';
  gc.fillRect(0, 0, size, size);
  return { map: finish(cc, true, 22, 13), bump: finish(cb, false, 22, 13) };
}

/** Anodised aluminium with a hexagonal micro-perforation pattern (speaker grille). */
export function perforatedTextures() {
  const size = 256;
  const { c: cb, g: gb } = canvas(size);
  gb.fillStyle = '#ffffff';
  gb.fillRect(0, 0, size, size);
  // brushed streaks
  for (let i = 0; i < 900; i++) {
    const y = Math.random() * size;
    gb.strokeStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
    gb.beginPath(); gb.moveTo(0, y); gb.lineTo(size, y + (Math.random() - 0.5) * 2); gb.stroke();
  }
  const step = size / 12;
  const rowH = step * 0.866;
  const rows = Math.round(size / rowH);
  const rh = size / rows;
  for (let r = 0; r <= rows; r++) {
    for (let k = -1; k <= 12; k++) {
      const x = k * step + (r % 2 ? step / 2 : 0);
      const y = r * rh;
      const grd = gb.createRadialGradient(x, y, 0, x, y, step * 0.26);
      grd.addColorStop(0, '#000');
      grd.addColorStop(0.7, '#111');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      gb.fillStyle = grd;
      gb.beginPath(); gb.arc(x, y, step * 0.26, 0, Math.PI * 2); gb.fill();
    }
  }
  const { c: cc, g: gc } = canvas(size);
  gc.drawImage(cb, 0, 0);
  gc.globalCompositeOperation = 'screen';
  gc.fillStyle = 'rgba(70,70,70,1)';
  gc.fillRect(0, 0, size, size);
  return { map: finish(cc, true, 9, 5), bump: finish(cb, false, 9, 5) };
}

/** Fine pebble grain, used for the vegan-leather strap. */
export function grainTexture() {
  const size = 128;
  const { c, g } = canvas(size);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 0.6 + Math.random() * 1.6;
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return finish(c, false, 12, 1);
}

/** Soft radial blob used as an ambient contact shadow under the product. */
export function contactShadowTexture() {
  const size = 256;
  const { c, g } = canvas(size);
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)');
  grd.addColorStop(0.32, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.62, 'rgba(0,0,0,0.12)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return finish(c, true);
}

/** Printed label for the battery pack. */
export function batteryLabelTexture() {
  const { c, g } = canvas(256);
  c.height = 96;
  g.fillStyle = '#e9ecef';
  g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#1f6feb';
  g.fillRect(0, 0, 10, 96);
  g.fillStyle = '#1b1f24';
  g.font = '700 30px -apple-system, "Apple SD Gothic Neo", sans-serif';
  g.fillText('7,800 mAh', 26, 44);
  g.font = '500 15px -apple-system, "Apple SD Gothic Neo", sans-serif';
  g.fillStyle = '#5c6670';
  g.fillText('Li-ion 3.7V · MORAE CELL', 26, 72);
  return finish(c, true);
}

/** Circuit board: dark solder mask with gold traces. */
export function pcbTexture() {
  const size = 256;
  const { c, g } = canvas(size);
  g.fillStyle = '#123524';
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(214,178,94,${0.35 + Math.random() * 0.4})`;
    g.lineWidth = 1 + Math.random() * 1.5;
    let x = Math.random() * size, y = Math.random() * size;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      if (Math.random() > 0.5) x += (Math.random() - 0.5) * 120; else y += (Math.random() - 0.5) * 120;
      g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = 'rgba(230,196,110,0.9)';
    g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
  }
  return finish(c, true);
}
