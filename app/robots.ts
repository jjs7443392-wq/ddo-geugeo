import type { MetadataRoute } from "next";
import { SITE } from "@/lib/words";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/names" }, sitemap: `${SITE}/sitemap.xml` };
}
