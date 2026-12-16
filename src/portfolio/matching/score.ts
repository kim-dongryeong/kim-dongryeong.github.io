import { RHYTHM, type Profile } from './data';

/** 목적격 조사: 받침이 있으면 '을', 없으면 '를'. */
function withObj(word: string) {
  const c = word.charCodeAt(word.length - 1);
  return word + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '을' : '를');
}

export interface Me {
  nick: string;
  interests: string[];
  values: string[];
  rhythm: [number, number, number];
  show: 'all' | 'f' | 'm';
  ageMin: number;
  ageMax: number;
  maxKm: number;
}

export interface ScorePart {
  key: string;
  label: string;
  pts: number;
  max: number;
  detail: string;
  rule: string;
}

export interface Score {
  total: number;
  parts: ScorePart[];
  sharedInterests: string[];
  sharedValues: string[];
}

/**
 * Compatibility on a 100-point scale. Every point is traceable to one rule, and
 * the rules are shown to the user verbatim in the "왜 이 점수?" sheet.
 */
export function compatibility(me: Me, p: Profile): Score {
  const sharedInterests = p.interests.filter((i) => me.interests.includes(i));
  const sharedValues = p.values.filter((v) => me.values.includes(v));
  const parts: ScorePart[] = [];

  const iPts = 35 * Math.min(1, sharedInterests.length / 3);
  parts.push({
    key: 'interests', label: '공통 관심사', pts: iPts, max: 35,
    detail: sharedInterests.length ? `${sharedInterests.length}개 겹침: ${sharedInterests.join(', ')}` : '겹치는 관심사가 없어요',
    rule: '겹치는 관심사 1개당 약 11.7점, 3개 이상이면 만점',
  });

  const vPts = 25 * Math.min(1, sharedValues.length / 2);
  parts.push({
    key: 'values', label: '중요하게 여기는 가치', pts: vPts, max: 25,
    detail: sharedValues.length ? `${withObj(sharedValues.join(', '))} 둘 다 골랐어요` : '고른 가치가 서로 달라요',
    rule: '같은 가치 1개당 12.5점, 2개 이상이면 만점',
  });

  const diffs = RHYTHM.map((_, k) => Math.abs(me.rhythm[k] - p.rhythm[k]));
  const rPts = 25 * (1 - diffs.reduce((a, b) => a + b, 0) / 12);
  parts.push({
    key: 'rhythm', label: '생활 리듬', pts: rPts, max: 25,
    detail: RHYTHM.map((r, k) => `${r.label} ${diffs[k] === 0 ? '같음' : `${diffs[k]}칸 차이`}`).join(' · '),
    rule: '세 가지 슬라이더의 칸 차이 합(최대 12칸)만큼 비율로 감점',
  });

  const inKm = p.km <= me.maxKm;
  const dPts = inKm ? 10 * (1 - 0.5 * (p.km / me.maxKm)) : 0;
  parts.push({
    key: 'distance', label: '거리', pts: dPts, max: 10,
    detail: inKm ? `${p.km}km — 설정한 ${me.maxKm}km 안` : `${p.km}km — 설정한 ${me.maxKm}km 밖`,
    rule: '설정 거리 안이면 5~10점(가까울수록 높음), 밖이면 0점',
  });

  const inAge = p.age >= me.ageMin && p.age <= me.ageMax;
  const near = !inAge && (Math.abs(p.age - me.ageMin) <= 2 || Math.abs(p.age - me.ageMax) <= 2);
  const aPts = inAge ? 5 : near ? 2 : 0;
  parts.push({
    key: 'age', label: '나이 범위', pts: aPts, max: 5,
    detail: inAge ? `${p.age}세 — ${me.ageMin}~${me.ageMax}세 안` : `${p.age}세 — ${me.ageMin}~${me.ageMax}세 밖${near ? '(2살 이내)' : ''}`,
    rule: '범위 안 5점, 범위에서 2살 이내 2점, 그 밖 0점',
  });

  const total = Math.round(parts.reduce((a, p) => a + p.pts, 0));
  return { total, parts, sharedInterests, sharedValues };
}

/** The demo's stand-in for the other person's decision. Shown to the user in the UI. */
export const LIKE_BACK_THRESHOLD = 55;
