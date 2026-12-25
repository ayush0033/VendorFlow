import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          background: "#14213D",
          borderRadius: 42,
          padding: 36,
          gap: 14,
        }}
      >
        <div
          style={{
            width: 78,
            height: 22,
            borderRadius: 11,
            background: "#16B8A6",
          }}
        />
        <div
          style={{
            width: 96,
            height: 22,
            borderRadius: 11,
            background: "#625BFF",
            marginLeft: 12,
          }}
        />
        <div
          style={{
            width: 72,
            height: 22,
            borderRadius: 11,
            background: "#FFFFFF",
            marginLeft: 6,
          }}
        />
      </div>
    ),
    { ...size }
  );
}
