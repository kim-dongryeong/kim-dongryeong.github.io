// Saving a set. Everything stays in the visitor's own browser or in files and links they hold; nothing goes to a server.
//   1. autosave   — the two decks, tempo and crossfader are kept in localStorage and come back on the next visit
//   2. slots      — named saves in localStorage, to keep several sets side by side
//   3. share link — the whole set compressed (deflate) into the part of the URL after '#', which browsers never send to a server
//   4. file       — export / import a plain .txt file that is also readable as code

import { t as $t } from './i18n';

export interface SetState { v: 1; a: string; b: string; tempo: number; xf: number; name?: string; at?: number; scenes?: ({ name: string; a: string; b: string } | null)[]; /** the page that made the link */ from?: 'intro' }

const AUTO = 'nc-autosave-v1';
const SLOTS = 'nc-slots-v1';

export function saveAuto(s: SetState) {
  try { localStorage.setItem(AUTO, JSON.stringify(s)); } catch { /* storage full or blocked */ }
}
export function loadAuto(): SetState | null {
  try { const v = JSON.parse(localStorage.getItem(AUTO) || 'null'); return v && v.v === 1 ? v : null; } catch { return null; }
}
export function clearAuto() { try { localStorage.removeItem(AUTO); } catch { /* ignore */ } }

export function listSlots(): SetState[] {
  try { const v = JSON.parse(localStorage.getItem(SLOTS) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function putSlot(s: SetState): boolean {
  const all = listSlots().filter((x) => x.name !== s.name);
  all.unshift(s);
  try { localStorage.setItem(SLOTS, JSON.stringify(all)); return true; } catch { return false; }
}
export function deleteSlot(name: string) {
  try { localStorage.setItem(SLOTS, JSON.stringify(listSlots().filter((x) => x.name !== name))); } catch { /* ignore */ }
}

// ---------- share link ----------
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function toLink(s: SetState, path = location.pathname): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify({ ...s, name: undefined, at: undefined }));
  const packed = 'CompressionStream' in window ? 'z' + b64url(await pipe(raw, new CompressionStream('deflate-raw'))) : 'j' + b64url(raw);
  return `${location.origin}${path}#set=${packed}`;
}

export async function fromHash(hash: string): Promise<SetState | null> {
  const m = /[#&]set=([zj])([A-Za-z0-9_-]+)/.exec(hash);
  if (!m) return null;
  try {
    let bytes: Uint8Array = unb64url(m[2]);
    if (m[1] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    const v = JSON.parse(new TextDecoder().decode(bytes));
    return v && v.v === 1 && typeof v.a === 'string' && typeof v.b === 'string' ? v : null;
  } catch { return null; }
}

// ---------- file ----------
const SEP_A = '// ===== DECK A =====';
const SEP_B = '// ===== DECK B =====';

export function toFile(s: SetState): string {
  return $t`// 밤의 회로 (Night Circuit) 세트 파일 · tempo ${s.tempo} · crossfader ${s.xf.toFixed(2)}\n${SEP_A}\n${s.a.trimEnd()}\n${SEP_B}\n${s.b.trimEnd()}\n`;
}

export function fromFile(text: string): SetState | null {
  const ia = text.indexOf(SEP_A), ib = text.indexOf(SEP_B);
  if (ia < 0 && ib < 0) {
    // a plain pattern file: load it into deck A
    return text.trim() ? { v: 1, a: text, b: '', tempo: Number(/tempo\s+(\d+(\.\d+)?)/.exec(text)?.[1] ?? 120), xf: 0 } : null;
  }
  if (ia < 0 || ib < 0 || ib < ia) return null;
  const head = text.slice(0, ia);
  return {
    v: 1,
    a: text.slice(ia + SEP_A.length, ib).replace(/^\n/, ''),
    b: text.slice(ib + SEP_B.length).replace(/^\n/, ''),
    tempo: Number(/tempo\s+(\d+(\.\d+)?)/.exec(head)?.[1] ?? 120),
    xf: Number(/crossfader\s+([\d.]+)/.exec(head)?.[1] ?? 0),
  };
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
