// Abstract generated avatars: a gradient field, soft blobs and the first letter of the name.
// Deterministic per profile id, so the same person always looks the same. No photos.

function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

let uid = 0;

export function avatarSVG(id: string, name: string, hue: [number, number], opts: { letter?: boolean; size?: 'card' | 'thumb' } = {}) {
  const r = seeded(id);
  const n = ++uid;
  const [h1, h2] = hue;
  const blobs = Array.from({ length: 4 }, (_, i) => {
    const cx = 10 + r() * 80, cy = 10 + r() * 80, rad = 22 + r() * 30;
    const h = i % 2 ? h1 : h2;
    const l = 55 + r() * 20;
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="hsl(${h} 85% ${l.toFixed(0)}%)" opacity="${(0.55 + r() * 0.35).toFixed(2)}"/>`;
  }).join('');
  const rings = opts.size === 'card'
    ? Array.from({ length: 3 }, () => {
        const cx = r() * 100, cy = r() * 100, rr = 10 + r() * 30;
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rr.toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".6"/>`;
      }).join('')
    : '';
  const letter = opts.letter === false ? '' : `<text x="50" y="${opts.size === 'card' ? 40 : 50}" dy=".35em" text-anchor="middle" font-size="${opts.size === 'card' ? 24 : 44}" font-weight="800" fill="#fff" fill-opacity="${opts.size === 'card' ? 0.38 : 0.92}" font-family="-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif" style="paint-order:stroke" stroke="rgba(0,0,0,.08)" stroke-width="1">${name.slice(0, 1)}</text>`;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="ag${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h1} 70% 62%)"/><stop offset="1" stop-color="hsl(${h2} 75% 48%)"/></linearGradient>
      <filter id="af${n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <rect width="100" height="100" fill="url(#ag${n})"/>
    <g filter="url(#af${n})">${blobs}</g>
    ${rings}
    ${letter}
  </svg>`;
}
