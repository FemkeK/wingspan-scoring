import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wingspan Scoring",
    short_name: "Wingspan",
    description: "Score sheets and stats for Wingspan game nights",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ec",
    theme_color: "#2d5a3d",
    icons: [
      { src: "/icons/icon-192", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/maskable-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
