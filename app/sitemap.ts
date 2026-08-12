import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getAppUrl();
  return ["", "/forums", "/about", "/faq", "/blog", "/privacy-policy", "/terms-of-use"].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/forums" ? "daily" as const : "monthly" as const,
    priority: path === "" ? 1 : path === "/forums" ? 0.8 : 0.5,
  }));
}
