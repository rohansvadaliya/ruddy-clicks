import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: 32,
        height: 32,
        background: "#1a5c38",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 5,
      }}
    >
      <span
        style={{
          color: "white",
          fontSize: 23,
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
