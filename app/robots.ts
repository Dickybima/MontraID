import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

// Served as /robots.txt. Without it, /robots.txt would fall through to the /[name] page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${config.siteUrl}/sitemap.xml`,
  };
}
