import { ImageResponse } from "next/og";

export const alt = "CarMetric — Know what your car really costs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0b0d0c",
        color: "#f2f5f1",
        padding: "72px 80px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="64" height="64" viewBox="0 0 32 32">
          <path
            d="M5 22a11 11 0 1 1 22 0"
            fill="none"
            stroke="#f2f5f1"
            strokeOpacity="0.35"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M5 22a11 11 0 0 1 17.6-8.8"
            fill="none"
            stroke="#b7f34a"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M16 22l6.5-7" stroke="#f2f5f1" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="22" r="2.6" fill="#f2f5f1" />
        </svg>
        <div style={{ fontSize: 44, fontWeight: 700 }}>CarMetric</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1, letterSpacing: -2 }}>
          Know what your car
        </div>
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          really costs.
        </div>
        <div style={{ marginTop: 32, fontSize: 32, color: "#9aa59c" }}>
          Fuel, trip, ownership, loan, maintenance and EV charging calculators
        </div>
      </div>
      <div
        style={{ display: "flex", height: 10, width: 260, background: "#b7f34a", borderRadius: 5 }}
      />
    </div>,
    size,
  );
}
