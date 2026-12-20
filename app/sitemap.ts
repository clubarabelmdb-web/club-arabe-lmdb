import type { MetadataRoute } from "next";

const siteUrl = new URL(
  (process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app").replace(/\/+$/, "")
);

const publicPages = [
  { path: "/", priority: 1 },
  { path: "/a-propos", priority: 0.7 },
  { path: "/actualites", priority: 0.8 },
  { path: "/activites", priority: 0.8 },
  { path: "/galerie", priority: 0.7 },
  { path: "/contact", priority: 0.6 },
  { path: "/aide", priority: 0.5 },
  { path: "/cotisation", priority: 0.5 },
  { path: "/inscription", priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map(({ path, priority }) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority,
  }));
}
