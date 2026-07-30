// Shared bird mark used to rasterize PWA icons via next/og's ImageResponse
// (Satori). Colors are hardcoded hex rather than CSS variables because these
// are rendered outside any document/stylesheet context — same reasoning as
// app/icon.svg. Keep this path data in sync with components/icons/BirdIcon.tsx
// and app/icon.svg if the logo ever changes.

export function BirdMark({ pixelSize }: { pixelSize: number }) {
  return (
    <svg
      width={pixelSize}
      height={pixelSize}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#2d5a3d"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2 C15.5 5, 17 10, 17 14 C17 17, 15 19.5, 12 21 C9 19.5, 7 17, 7 14 C7 10, 8.5 5, 12 2 Z" />
      <path d="M12 3v17.5" />
      <path d="M12 7 8.5 9M12 7l3.5 2M12 10 8 12.3M12 10l4 2.3M12 13 8 15.5M12 13l4 2.5M12 16 8.5 18.3M12 16l3.5 2.3" />
    </svg>
  );
}

export function IconCanvas({ size, iconScale = 0.6 }: { size: number; iconScale?: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#faf6ec",
      }}
    >
      <BirdMark pixelSize={Math.round(size * iconScale)} />
    </div>
  );
}
