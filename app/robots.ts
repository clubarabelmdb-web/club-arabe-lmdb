import type { MetadataRoute } from "next";

const siteUrl = new URL(
  (process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app").replace(/\/+$/, "")
);

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/membre", "/api"],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
