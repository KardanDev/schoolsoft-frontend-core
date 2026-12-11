import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SchoolSoft",
    short_name: "SchoolSoft",
    start_url: "/",
    scope: "/",
    display: "standalone",
    icons: [
      { src: "/icons/schoolsoft-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/schoolsoft-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/schoolsoft-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
