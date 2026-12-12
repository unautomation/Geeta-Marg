// Indian (Chaldean) numerology basics: psychic (birth day), destiny (full date) and name numbers.
const CHALDEAN: Record<string, number> = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 8, g: 3, h: 5, i: 1, j: 1, k: 2, l: 3, m: 4, n: 5, o: 7, p: 8, q: 1, r: 2, s: 3, t: 4, u: 6, v: 6, w: 6, x: 5, y: 1, z: 7 };
const reduce = (n: number): number => (n <= 9 ? n : reduce(String(n).split("").reduce((a, c) => a + Number(c), 0)));

export function computeNumerology(name: string, dob: string) {
  const digits = dob.replace(/\D/g, "");
  const day = Number(dob.split("-")[2]);
  const nameSum = name.toLowerCase().replace(/[^a-z]/g, "").split("").reduce((a, c) => a + (CHALDEAN[c] ?? 0), 0);
  return {
    psychic: reduce(day),
    destiny: reduce(digits.split("").reduce((a, c) => a + Number(c), 0)),
    nameNumber: nameSum ? reduce(nameSum) : null,
  };
}

export const NUMBER_TONE: Record<number, string> = {
  1: "leader; wants autonomy and clear direction",
  2: "sensitive and cooperative; needs gentleness",
  3: "expressive and optimistic; likes encouragement",
  4: "practical and methodical; likes concrete steps",
  5: "restless and adaptable; likes variety and quick wins",
  6: "responsible and family-minded; responds to care for others",
  7: "reflective and private; likes depth and reasons",
  8: "ambitious and serious; respects discipline and results",
  9: "idealistic and passionate; responds to purpose",
};
