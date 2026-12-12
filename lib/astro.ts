// Vedic astrology basics computed in-house (no paid service):
// Western Sun sign (tropical), Moon sign (sidereal rashi, Lahiri), Nakshatra, and Mangal dosha (from the Moon).
// Accuracy: Moon within ~0.1°, Mars within ~1°: enough for sign/nakshatra except right on a boundary.
const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);

export const SIGNS_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const RASHI_HI = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];
export const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
export const NAKSHATRAS_HI = ["अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा", "मघा", "पूर्वा फाल्गुनी", "उत्तरा फाल्गुनी", "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वा भाद्रपद", "उत्तरा भाद्रपद", "रेवती"];

function julianDay(utc: Date): number {
  return utc.getTime() / 86400000 + 2440587.5;
}

function sunTropical(T: number): number {
  const L0 = 280.46646 + 36000.76983 * T;
  const M = 357.52911 + 35999.05029 * T;
  const C = (1.914602 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  return norm(L0 + C);
}

function moonTropical(T: number): number {
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const E = 1 - 0.002516 * T;
  const terms =
    6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * Mp) -
    0.185116 * E * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * Mp) + 0.057066 * E * sin(2 * D - M - Mp) +
    0.053322 * sin(2 * D + Mp) + 0.045758 * E * sin(2 * D - M) - 0.040923 * E * sin(M - Mp) - 0.03472 * sin(D) -
    0.030383 * E * sin(M + Mp) + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(Mp + 2 * F) + 0.01098 * sin(Mp - 2 * F) +
    0.010675 * sin(4 * D - Mp) + 0.010034 * sin(3 * Mp) + 0.008548 * sin(4 * D - 2 * Mp) - 0.007888 * E * sin(2 * D + M - Mp) -
    0.006766 * E * sin(2 * D + M) - 0.005163 * sin(D - Mp);
  return norm(Lp + terms);
}

// Heliocentric J2000 ecliptic position from approximate Keplerian elements (JPL, 1800–2050).
function helio(el: number[], rates: number[], T: number) {
  const [a, e, I, L, wbar, O] = el.map((v, i) => v + rates[i] * T);
  const w = wbar - O;
  let M = norm(L - wbar);
  if (M > 180) M -= 360;
  let Ecc = M + (e / RAD) * sin(M);
  for (let k = 0; k < 8; k++) Ecc = Ecc + (M - (Ecc - (e / RAD) * sin(Ecc))) / (1 - e * cos(Ecc));
  const xp = a * (cos(Ecc) - e);
  const yp = a * Math.sqrt(1 - e * e) * sin(Ecc);
  const x = (cos(w) * cos(O) - sin(w) * sin(O) * cos(I)) * xp + (-sin(w) * cos(O) - cos(w) * sin(O) * cos(I)) * yp;
  const y = (cos(w) * sin(O) + sin(w) * cos(O) * cos(I)) * xp + (-sin(w) * sin(O) + cos(w) * cos(O) * cos(I)) * yp;
  return { x, y };
}
const EARTH = { el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], r: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0] };
const MARS = { el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], r: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] };

function marsJ2000(T: number): number {
  const e = helio(EARTH.el, EARTH.r, T);
  const m = helio(MARS.el, MARS.r, T);
  return norm((Math.atan2(m.y - e.y, m.x - e.x) / RAD));
}

const LAHIRI_J2000 = 23.853;
const ayanamsa = (T: number) => LAHIRI_J2000 + 1.3969 * T;

export type AstroResult = {
  sunSign: string; sunSignIdx: number;
  moonSign: string; moonSignHi: string; moonSignIdx: number;
  nakshatra: string; nakshatraHi: string; pada: number;
  mangalDosha: "present_from_moon" | "none"; marsHouseFromMoon: number;
  approximate: boolean;
};

/** dob: YYYY-MM-DD, time: HH:MM (local), utcOffsetMin: e.g. 330 for India. */
export function computeAstro(dob: string, time: string | null, utcOffsetMin = 330): AstroResult {
  const [y, mo, d] = dob.split("-").map(Number);
  const [hh, mm] = (time && /^\d{1,2}:\d{2}$/.test(time) ? time : "12:00").split(":").map(Number);
  const utc = new Date(Date.UTC(y, mo - 1, d, hh, mm) - utcOffsetMin * 60000);
  const T = (julianDay(utc) - 2451545) / 36525;

  const sunT = sunTropical(T);
  const moonSid = norm(moonTropical(T) - ayanamsa(T));
  const marsSid = norm(marsJ2000(T) - LAHIRI_J2000);

  const sunSignIdx = Math.floor(sunT / 30);
  const moonSignIdx = Math.floor(moonSid / 30);
  const nak = Math.floor(moonSid / (360 / 27));
  const pada = Math.floor((moonSid % (360 / 27)) / (360 / 108)) + 1;
  const marsHouse = ((Math.floor(marsSid / 30) - moonSignIdx + 12) % 12) + 1;
  return {
    sunSign: SIGNS_EN[sunSignIdx], sunSignIdx,
    moonSign: SIGNS_EN[moonSignIdx], moonSignHi: RASHI_HI[moonSignIdx], moonSignIdx,
    nakshatra: NAKSHATRAS[nak], nakshatraHi: NAKSHATRAS_HI[nak], pada,
    mangalDosha: [1, 2, 4, 7, 8, 12].includes(marsHouse) ? "present_from_moon" : "none",
    marsHouseFromMoon: marsHouse,
    approximate: !time,
  };
}

// One-line tone hints per sign (used only to shape tone, never shown as a prediction).
export const SIGN_TONE = [
  "energetic and direct; likes quick, bold action steps",
  "steady and practical; values security and patience",
  "curious and talkative; likes options and ideas",
  "caring and emotional; needs warmth and reassurance first",
  "proud and generous; responds to respect and encouragement",
  "detail-minded; likes precise, orderly plans",
  "fair-minded; values harmony and balanced views",
  "intense and private; values honesty and depth",
  "optimistic and freedom-loving; likes big-picture meaning",
  "disciplined and ambitious; likes structure and long-term plans",
  "independent and original; likes reasoning, dislikes being told",
  "sensitive and imaginative; responds to gentle, spiritual framing",
];
