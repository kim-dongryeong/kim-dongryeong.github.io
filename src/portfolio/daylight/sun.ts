// Solar position and sunrise / sunset, after the NOAA Solar Calculator
// (equations from Jean Meeus, "Astronomical Algorithms"). Accuracy: about 1 minute
// for sunrise and sunset at Korean latitudes, limited mostly by atmospheric refraction.
// All public times are minutes after local midnight in Korea Standard Time (UTC+9, no DST).

export const KST_OFFSET_MIN = 9 * 60;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Zenith angles (degrees) for the events we compute. */
export const ZENITH = {
  /** Upper limb touches the horizon: 0.833° = 34′ refraction + 16′ solar radius. */
  sun: 90.833,
  /** Civil twilight: centre of the sun 6° below the horizon. */
  civil: 96,
} as const;

export interface City {
  id: string;
  name: string;
  /** degrees north */
  lat: number;
  /** degrees east */
  lon: number;
  note?: string;
}

// Coordinates are those of each city hall / county office (rounded to 0.001°).
export const CITIES: City[] = [
  { id: 'seoul', name: '서울', lat: 37.566, lon: 126.978 },
  { id: 'incheon', name: '인천', lat: 37.456, lon: 126.705 },
  { id: 'baengnyeong', name: '백령도', lat: 37.959, lon: 124.665, note: '한국 서쪽 끝 무렵' },
  { id: 'chuncheon', name: '춘천', lat: 37.881, lon: 127.730 },
  { id: 'gangneung', name: '강릉', lat: 37.752, lon: 128.876 },
  { id: 'ulleung', name: '울릉도', lat: 37.484, lon: 130.906, note: '한국 동쪽 끝 무렵' },
  { id: 'daejeon', name: '대전', lat: 36.350, lon: 127.385 },
  { id: 'daegu', name: '대구', lat: 35.871, lon: 128.601 },
  { id: 'gwangju', name: '광주', lat: 35.160, lon: 126.853 },
  { id: 'mokpo', name: '목포', lat: 34.812, lon: 126.392 },
  { id: 'busan', name: '부산', lat: 35.180, lon: 129.076 },
  { id: 'jeju', name: '제주', lat: 33.500, lon: 126.531 },
];

/** Julian Day at 0h UT of a calendar date. */
export function julianDay(y: number, m: number, d: number): number {
  return Date.UTC(y, m - 1, d) / 86400000 + 2440587.5;
}

function mod360(x: number) {
  return ((x % 360) + 360) % 360;
}

/** Declination (deg) and equation of time (min) at a Julian Day. */
export function solarCoords(jd: number) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = mod360(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * M * RAD) * 0.000289;
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const meanObliq = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const obliq = meanObliq + 0.00256 * Math.cos(omega * RAD);
  const decl = Math.asin(Math.sin(obliq * RAD) * Math.sin(appLong * RAD)) * DEG;
  const y = Math.tan((obliq / 2) * RAD) ** 2;
  const eqTime =
    4 *
    DEG *
    (y * Math.sin(2 * L0 * RAD) -
      2 * e * Math.sin(M * RAD) +
      4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) -
      0.5 * y * y * Math.sin(4 * L0 * RAD) -
      1.25 * e * e * Math.sin(2 * M * RAD));
  return { decl, eqTime };
}

/** Hour angle (deg) at which the sun reaches `zenith`; NaN if it never does. */
function hourAngle(lat: number, decl: number, zenith: number) {
  const c =
    Math.cos(zenith * RAD) / (Math.cos(lat * RAD) * Math.cos(decl * RAD)) -
    Math.tan(lat * RAD) * Math.tan(decl * RAD);
  if (c > 1 || c < -1) return NaN;
  return Math.acos(c) * DEG;
}

export interface DayTimes {
  /** minutes after local (KST) midnight */
  rise: number;
  set: number;
  noon: number;
  /** minutes of daylight */
  length: number;
  /** sun elevation at solar noon, degrees */
  noonElevation: number;
  decl: number;
  eqTime: number;
}

/**
 * Sunrise, sunset and solar noon for a date (KST) and place.
 * Each event is iterated: the solar coordinates are re-evaluated at the event's own time.
 */
export function sunTimes(y: number, m: number, d: number, lat: number, lon: number, zenith: number = ZENITH.sun): DayTimes {
  const jd0 = julianDay(y, m, d) - KST_OFFSET_MIN / 1440; // JD at local midnight
  // Solar noon (UT minutes after jd0's UT date start are handled via local minutes)
  let noon = 720;
  for (let i = 0; i < 3; i++) {
    const { eqTime } = solarCoords(jd0 + noon / 1440);
    noon = 720 - 4 * lon - eqTime + KST_OFFSET_MIN;
  }
  const event = (sign: -1 | 1) => {
    let t = noon + sign * 360;
    for (let i = 0; i < 4; i++) {
      const { decl, eqTime } = solarCoords(jd0 + t / 1440);
      const ha = hourAngle(lat, decl, zenith);
      if (Number.isNaN(ha)) return NaN;
      t = 720 - 4 * (lon - sign * ha) - eqTime + KST_OFFSET_MIN;
    }
    return t;
  };
  const rise = event(-1);
  const set = event(1);
  const { decl, eqTime } = solarCoords(jd0 + noon / 1440);
  return { rise, set, noon, length: set - rise, noonElevation: 90 - Math.abs(lat - decl), decl, eqTime };
}

/**
 * Sun elevation and azimuth at a local KST time.
 * Elevation includes the NOAA approximate atmospheric refraction correction.
 * Azimuth is measured clockwise from north (90 = east, 180 = south).
 */
export function sunPosition(y: number, m: number, d: number, minutes: number, lat: number, lon: number) {
  const jd = julianDay(y, m, d) + (minutes - KST_OFFSET_MIN) / 1440;
  const { decl, eqTime } = solarCoords(jd);
  const tst = minutes + eqTime + 4 * lon - KST_OFFSET_MIN; // true solar time, minutes
  let ha = tst / 4 - 180;
  if (ha < -180) ha += 360;
  const cosZ =
    Math.sin(lat * RAD) * Math.sin(decl * RAD) + Math.cos(lat * RAD) * Math.cos(decl * RAD) * Math.cos(ha * RAD);
  const zen = Math.acos(Math.min(1, Math.max(-1, cosZ))) * DEG;
  const el = 90 - zen;
  let refr = 0;
  if (el <= 85) {
    const te = Math.tan(el * RAD);
    if (el > 5) refr = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5;
    else if (el > -0.575) refr = 1735 + el * (-518.2 + el * (103.4 + el * (-12.79 + el * 0.711)));
    else refr = -20.772 / te;
    refr /= 3600;
  }
  const azDen = Math.cos(lat * RAD) * Math.sin(zen * RAD);
  let az: number;
  if (Math.abs(azDen) > 1e-3) {
    let a = (Math.sin(lat * RAD) * Math.cos(zen * RAD) - Math.sin(decl * RAD)) / azDen;
    a = Math.min(1, Math.max(-1, a));
    az = 180 - Math.acos(a) * DEG;
    if (ha > 0) az = -az;
    az = mod360(az);
  } else {
    az = lat > 0 ? 180 : 0;
  }
  return { elevation: el + refr, azimuth: az };
}

export interface YearDay {
  y: number;
  m: number;
  d: number;
  /** 0-based day of year */
  doy: number;
  sun: DayTimes;
  civilRise: number;
  civilSet: number;
}

export function yearSeries(year: number, lat: number, lon: number): YearDay[] {
  const out: YearDay[] = [];
  const start = Date.UTC(year, 0, 1);
  for (let i = 0; ; i++) {
    const dt = new Date(start + i * 86400000);
    if (dt.getUTCFullYear() !== year) break;
    const y = year, m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
    const sun = sunTimes(y, m, d, lat, lon);
    const civ = sunTimes(y, m, d, lat, lon, ZENITH.civil);
    out.push({ y, m, d, doy: i, sun, civilRise: civ.rise, civilSet: civ.set });
  }
  return out;
}

/** "05:11" from minutes after midnight (rounded to the nearest minute). */
export function hhmm(min: number): string {
  if (!Number.isFinite(min)) return '—';
  const r = Math.round(min);
  const h = Math.floor(r / 60);
  const mm = r - h * 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** "14시간 47분" */
export function duration(min: number): string {
  const r = Math.round(min);
  const h = Math.floor(r / 60);
  const mm = r - h * 60;
  return mm ? `${h}시간 ${mm}분` : `${h}시간`;
}
