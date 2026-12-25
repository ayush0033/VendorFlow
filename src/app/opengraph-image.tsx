import { ImageResponse } from "next/og";

export const alt = "VendorFlow — Every supplier. Every document. Every decision. One place.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F7F8FC",
          padding: 72,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              background: "#14213D",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: 14,
              gap: 6,
            }}
          >
            <div style={{ width: 28, height: 8, borderRadius: 4, background: "#16B8A6" }} />
            <div style={{ width: 34, height: 8, borderRadius: 4, background: "#625BFF", marginLeft: 5 }} />
            <div style={{ width: 26, height: 8, borderRadius: 4, background: "#FFFFFF", marginLeft: 2 }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 42, fontWeight: 700, color: "#14213D", letterSpacing: -1 }}>
            <span>Vendor</span>
            <span style={{ color: "#625BFF" }}>Flow</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: "#14213D", lineHeight: 1.08, letterSpacing: -2 }}>
            Supplier management, without the operational chaos.
          </div>
          <div style={{ fontSize: 26, color: "#727B8D", maxWidth: 900 }}>
            Every supplier. Every document. Every decision. One place. Free &amp; open-source with AES-256-GCM encrypted security.
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          <div
            style={{
              background: "#14213D",
              color: "#FFFFFF",
              borderRadius: 999,
              padding: "12px 26px",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            $0 / Forever • MIT Open Source
          </div>
          <div
            style={{
              background: "#ECFCFA",
              color: "#0E7469",
              border: "2px solid #A4EFE5",
              borderRadius: 999,
              padding: "12px 26px",
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            AES-256-GCM Encrypted
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
