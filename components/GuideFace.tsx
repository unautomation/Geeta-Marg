// Our own drawn faces for the four AI guides. Simple flat portraits, so nobody mistakes them for a real person.
import type { GuideId } from "@/lib/guides";

const BG: Record<GuideId, [string, string]> = {
  rishi: ["#F9C46B", "#E8833A"], devi: ["#F6B3A6", "#C8506B"], "counsellor-male": ["#9CCFC6", "#2F7F7B"], "counsellor-female": ["#C9BDE8", "#6F5BA8"],
};

export default function GuideFace({ id, size = 56 }: { id: GuideId; size?: number }) {
  const g = `gf-${id}`;
  const eyes = (c = "#3A241A", y = 51) => (<><path d={`M37 ${y}q4.5-4.2 9 0M54 ${y}q4.5-4.2 9 0`} fill="none" stroke={c} strokeWidth="2.1" strokeLinecap="round" /></>);
  const open = (c = "#33201A", y = 51) => (<><ellipse cx="41.5" cy={y} rx="2.3" ry="2.9" fill={c} /><ellipse cx="58.5" cy={y} rx="2.3" ry="2.9" fill={c} /><circle cx="42.3" cy={y - 1} r=".8" fill="#fff" /><circle cx="59.3" cy={y - 1} r=".8" fill="#fff" /></>);
  const nose = (c: string) => <path d="M50 52v6.5q-1.8 1.4-3 .4" fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ display: "block", borderRadius: "50%", flex: "none" }}>
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG[id][0]} /><stop offset="1" stopColor={BG[id][1]} /></linearGradient></defs>
      <rect width="100" height="100" fill={`url(#${g})`} />
      {id === "rishi" && (<>
        <circle cx="50" cy="44" r="33" fill="#FFF3CF" opacity=".45" />
        <path d="M12 104q4-26 38-26t38 26z" fill="#F4E3C8" /><path d="M30 82q10 14 42 22H88Q84 82 62 79z" fill="#E2702B" />
        <ellipse cx="50" cy="17" rx="10" ry="8.5" fill="#EDEAE4" /><path d="M41 21q9 5 18 0" stroke="#B5562A" strokeWidth="3" fill="none" />
        <path d="M25 52Q20 22 50 22t25 30q3 20-4 28H29q-7-8-4-28z" fill="#EDEAE4" />
        <rect x="43" y="66" width="14" height="16" fill="#A96C45" /><ellipse cx="50" cy="49" rx="19.5" ry="23" fill="#C08457" />
        <path d="M30.500 44Q34 27 50 27t19.500 17Q62 33 50 33T30.500 44z" fill="#EDEAE4" />
        <path d="M31 53q1 8 7 9 5-4 12-4t12 4q6-1 7-9 3 18-5 27-7 12-14 12t-14-12q-8-9-5-27z" fill="#FBF9F5" />
        <path d="M38 62q6-5.500 12-1.500 6-4 12 1.500-6 3.500-12 1-6 2.500-12-1z" fill="#E3DED5" /><path d="M45.500 66q4.500 3 9 0" stroke="#9A5A42" strokeWidth="1.800" fill="none" strokeLinecap="round" />
        {eyes()}<path d="M35.500 45.500q5-3.500 10.500-1M54 44.500q5.500-2.500 10.500 1" stroke="#F4F1EC" strokeWidth="3" fill="none" strokeLinecap="round" />{nose("#96603C")}
        <path d="M46 31v8q4 3 8 0v-8" fill="none" stroke="#F7EBD2" strokeWidth="2" /><path d="M50 32v7" stroke="#C7402D" strokeWidth="2" strokeLinecap="round" />
      </>)}
      {id === "devi" && (<>
        <circle cx="50" cy="44" r="33" fill="#FFE9D6" opacity=".5" />
        <path d="M23 92Q14 20 50 19t27 73z" fill="#2B1A1C" /><path d="M10 104q4-25 40-25t40 25z" fill="#0F7A78" />
        <path d="M17 104Q12 30 50 14q38 16 33 90-8-8-10-20Q77 36 50 24 23 36 27 84q-2 12-10 20z" fill="#15908B" /><path d="M27 84Q23 36 50 24q27 12 23 60" fill="none" stroke="#F3C55B" strokeWidth="2.500" />
        <rect x="43.500" y="66" width="13" height="17" fill="#B97A55" /><ellipse cx="50" cy="50" rx="18" ry="22" fill="#D2976D" />
        <path d="M32 50q1-22 18-22t18 22Q62 36 50 33 38 36 32 50z" fill="#2B1A1C" /><path d="M50 27v7" stroke="#C7402D" strokeWidth="2" />
        <circle cx="50" cy="41.500" r="2.400" fill="#C7402D" />{open("#33201A", 51)}
        <path d="M36 50.500q5-5.500 10.500-1M53.500 49.500q5.500-4.500 10.500 1" stroke="#2B1A1C" strokeWidth="1.700" fill="none" strokeLinecap="round" /><path d="M35.500 44.500q5-3.500 10-1M54.500 43.500q5-2.500 10 1" stroke="#3A221F" strokeWidth="1.600" fill="none" strokeLinecap="round" />
        {nose("#A66C48")}<circle cx="46.700" cy="58.300" r="1.200" fill="#F7D06A" /><path d="M44.500 64q5.500 4.500 11 0-5.500-2-11 0z" fill="#B5414B" />
        <circle cx="31.500" cy="59" r="2.300" fill="#F3C55B" /><circle cx="68.500" cy="59" r="2.300" fill="#F3C55B" /><path d="M39 84q11 9 22 0" stroke="#F3C55B" strokeWidth="2.400" fill="none" />
      </>)}
      {id === "counsellor-male" && (<>
        <path d="M10 104q3-25 40-25t40 25z" fill="#F4F1EA" /><path d="M10 104q3-25 29-25l11 25zM90 104q-3-25-29-25L50 104z" fill="#23495B" /><path d="M42 79l8 9 8-9" fill="#fff" />
        <rect x="42.500" y="65" width="15" height="17" rx="4" fill="#A56C48" /><ellipse cx="31" cy="53" rx="3.500" ry="5" fill="#BB7F57" /><ellipse cx="69" cy="53" rx="3.500" ry="5" fill="#BB7F57" />
        <path d="M31.500 46q0-20 18.500-20t18.500 20v8q-1 20-18.500 20T31.500 54z" fill="#C68B62" />
        <path d="M31.500 54q3 3 5 10 6-4 13.500-4t13.500 4q2-7 5-10 1 21-18.500 22T31.500 54z" fill="#2A1C18" /><path d="M43.500 65.500q6.500 4.500 13 0-6.500-1.800-13 0z" fill="#F7EEE8" />
        <path d="M29.500 48Q25 22 47 20q24-4 24 15 1 7-.500 13-2-9-6-13-11 4-25-.500-7 4-10 13.500z" fill="#2A1C18" />
        {open()}<path d="M35.500 45q5-3 10-.500M54.500 44.500q5-2.500 10 .500" stroke="#2A1C18" strokeWidth="2.300" fill="none" strokeLinecap="round" />{nose("#99633F")}
        <rect x="34" y="46" width="14" height="11" rx="5" fill="none" stroke="#2B3A42" strokeWidth="1.600" /><rect x="52" y="46" width="14" height="11" rx="5" fill="none" stroke="#2B3A42" strokeWidth="1.600" /><path d="M48 50.500q2-1.500 4 0" stroke="#2B3A42" strokeWidth="1.600" fill="none" />
      </>)}
      {id === "counsellor-female" && (<>
        <path d="M27 84Q16 24 50 20t24 64q-4 7-12 6H38q-8 1-11-6z" fill="#4A2B20" /><path d="M10 104q3-24 40-24t40 24z" fill="#F0B95C" /><path d="M39 80q11 13 22 0l-3-3H42z" fill="#FFF6E6" />
        <rect x="43.500" y="66" width="13" height="17" fill="#D9A07C" /><ellipse cx="50" cy="50" rx="18" ry="21.500" fill="#EFBE9B" />
        <path d="M31.500 52Q29 27 52 25q18 1 16.500 27-3-12-13-17-10 11-24 17z" fill="#5B3628" />
        {open("#37241D", 52)}<path d="M36 50.500q5-4.500 10-1M54 49.500q5-3.500 10 1" stroke="#3A241C" strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d="M36 45.500q5-3 9.500-.800M54.500 44.700q5-2.200 9.500.800" stroke="#5B3628" strokeWidth="1.700" fill="none" strokeLinecap="round" />
        {nose("#C98F6C")}<path d="M43 63q7 6.500 14 0-7-1.600-14 0z" fill="#fff" stroke="#B9525B" strokeWidth="1.300" /><circle cx="38" cy="58.500" r="3" fill="#E79A86" opacity=".45" /><circle cx="62" cy="58.500" r="3" fill="#E79A86" opacity=".45" />
        <circle cx="31.800" cy="60" r="1.600" fill="#fff" /><circle cx="68.200" cy="60" r="1.600" fill="#fff" />
      </>)}
    </svg>
  );
}
