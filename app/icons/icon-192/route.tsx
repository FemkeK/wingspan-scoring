import { ImageResponse } from "next/og";
import { IconCanvas } from "@/lib/pwa/iconMark";

export const dynamic = "force-static";

const SIZE = 192;

export async function GET() {
  return new ImageResponse(<IconCanvas size={SIZE} />, {
    width: SIZE,
    height: SIZE,
  });
}
