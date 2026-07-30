import { ImageResponse } from "next/og";
import { IconCanvas } from "@/lib/pwa/iconMark";

export const dynamic = "force-static";

const SIZE = 512;

// Extra padding (smaller iconScale) so Android's adaptive-icon masking
// (circle/squircle/rounded-square) can't clip the bird — the maskable icon
// spec's "safe zone" is a centered circle at 80% of the canvas diameter.
export async function GET() {
  return new ImageResponse(<IconCanvas size={SIZE} iconScale={0.5} />, {
    width: SIZE,
    height: SIZE,
  });
}
