import type { MetadataRoute } from "next";
import { BOOKS, categories } from "@/lib/catalog";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = ["", "/books", "/pricing"].map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const bookRoutes = BOOKS.map((b) => ({
    url: `${base}/books/${b.id}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const categoryRoutes = categories().map((c) => ({
    url: `${base}/books?category=${encodeURIComponent(c.slug)}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...bookRoutes, ...categoryRoutes];
}
