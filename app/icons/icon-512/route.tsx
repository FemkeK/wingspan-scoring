import { ImageResponse } from "next/og";
import { IconCanvas } from "@/lib/pwa/iconMark";

export const dynamic = "force-static";

const SIZE = 512;

export async function GET() {
  return new ImageResponse(<IconCanvas size={SIZE} />, {
    width: SIZE,
    height: SIZE,
  });
}
