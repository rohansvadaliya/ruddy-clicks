import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: 180,
        height: 180,
        background: "#1a5c38",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 36,
      }}
    >
      <span
        style={{
          color: "white",
          fontSize: 128,
          fontWeight: 800,
          fontStyle: "italic",
          lineHeight: 1,
        }}
      >
        R
      </span>
    </div>,
    { ...size }
  );
}
