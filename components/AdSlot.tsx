// Ad space. Shows a placeholder until Google AdSense is approved.
// When approved, replace the placeholder with the AdSense code Google gives you.
// Hide it for paid users (premium and pro) once plans are live.
export default function AdSlot() {
  return (
    <div
      style={{
        border: "1px dashed #E8D5B5",
        borderRadius: 12,
        padding: 8,
        textAlign: "center",
        fontSize: 12,
        color: "#7A5C45",
        background: "#FFFDF8",
        minHeight: 90,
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
