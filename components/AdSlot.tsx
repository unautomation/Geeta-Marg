// Ad space: a slim bottom banner (like standard 320x50 mobile banners).
// Shown only to free users; Premium removes all ads.
// When AdSense/AdMob is approved, put the ad code inside the box below.
export function showsAds(plan?: string | null) {
  return !plan || plan === "free";
}

export default function AdSlot({ plan }: { plan?: string | null }) {
  if (!showsAds(plan)) return null;
  return (
    <div
      style={{
        height: 50,
        borderTop: "1px solid #E8D5B5",
        textAlign: "center",
        fontSize: 11,
        color: "#9A7F68",
        background: "#FFFDF8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-label="Advertisement"
    >
      Advertisement
    </div>
  );
}
