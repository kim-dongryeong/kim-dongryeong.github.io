// Interface language. The source text is Korean; `t` looks the same sentence up in the English table.
//   t`${n}마디를 녹음했어요`   →  key '{}마디를 녹음했어요', English value 'Recorded {0} bars'
// Text that is written in the page's HTML is translated once, in place, by translatePage().

import { EN } from './en';

export type Lang = 'ko' | 'en';
const KEY = 'nc-lang';
const inBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

function detect(): Lang {
  if (!inBrowser) return 'ko';
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'ko' || url === 'en') { try { localStorage.setItem(KEY, url); } catch { /* private mode */ } return url; }
  try { const v = localStorage.getItem(KEY); if (v === 'ko' || v === 'en') return v; } catch { /* private mode */ }
  return /^ko/i.test(navigator.language) ? 'ko' : 'en';
}
export let lang: Lang = detect();
export function setLang(l: Lang) { lang = l; try { localStorage.setItem(KEY, l); } catch { /* private mode */ } }

/** sentences that had no English entry; read by the tests */
export const missing = new Set<string>();
const HANGUL = /[가-힣]/;

export function t(s: TemplateStringsArray, ...v: unknown[]): string {
  if (lang === 'ko') return s.reduce((a, x, i) => a + (i ? String(v[i - 1]) : '') + x, '');
  const key = s.join('{}');
  const en = EN[key];
  if (en === undefined) {
    if (HANGUL.test(key)) missing.add(key);
    return s.reduce((a, x, i) => a + (i ? String(v[i - 1]) : '') + x, '');
  }
  // '1 bars' reads badly; the plural nouns used in the table all drop a plain s
  return en.replace(/\{(\d)\}/g, (_, i) => String(v[Number(i)])).replace(/(^|[^\d.,])1 ((?:more )?(?:bar|error|step|note|octave|layer|file|link|control|chord|slot|scale|stem|character))s\b/g, '$11 $2');
}
/** look up a plain sentence */
export function tr(s: string): string {
  if (lang === 'ko' || !HANGUL.test(s)) return s;
  const en = EN[s];
  if (en === undefined) { missing.add(s); return s; }
  return en;
}

/** translate the text and labels already in the page */
export function translatePage(root: HTMLElement) {
  document.documentElement.lang = lang;
  if (lang === 'ko') return;
  // elements marked data-tr hold mixed markup (bold words, keys) and are replaced as a whole
  for (const el of root.querySelectorAll<HTMLElement>('[data-tr]')) {
    const key = el.innerHTML.replace(/\s+/g, ' ').trim();
    if (EN[key] !== undefined) el.innerHTML = EN[key]; else if (HANGUL.test(key)) missing.add(key);
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  for (const n of nodes) {
    if (n.parentElement?.closest('textarea, script, style, .hl')) continue;
    const raw = n.data, s = raw.replace(/\s+/g, ' ').trim();
    if (!HANGUL.test(s)) continue;
    n.data = (/^\s/.test(raw) ? ' ' : '') + tr(s) + (/\s$/.test(raw) ? ' ' : '');
  }
  for (const el of root.querySelectorAll<HTMLElement>('[aria-label], [title], [placeholder]')) {
    for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a); if (v && HANGUL.test(v)) el.setAttribute(a, tr(v)); }
  }
}
