import { ImageResponse } from "next/og";
import { IconCanvas } from "@/lib/pwa/iconMark";

export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Next.js auto-generates the apple-touch-icon <link> from this file. iOS
// renders transparent regions of apple-touch-icon as black, hence the
// opaque cream background baked into IconCanvas.
export default function AppleIcon() {
  return new ImageResponse(<IconCanvas size={size.width} />, size);
}
