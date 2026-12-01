import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/explore", "/market", "/burn"].map((p) => ({ url: `${config.siteUrl}${p}`, changeFrequency: "daily" as const }));
}
