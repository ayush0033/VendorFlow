import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/features", "/solutions", "/pricing", "/about", "/docs", "/contact"],
        disallow: ["/app", "/app/", "/master-admin", "/master-admin/", "/portal/", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
