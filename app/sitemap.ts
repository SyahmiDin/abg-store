import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/store`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/search?category=book`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/search?category=food`, changeFrequency: "weekly", priority: 0.7 },
  ];
}
