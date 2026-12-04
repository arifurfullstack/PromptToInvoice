import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.APP_URL || "http://localhost:3000";
  const routes = [
    "",
    "/features",
    "/how-it-works",
    "/pricing",
    "/use-cases/freelancers",
    "/use-cases/consultants",
    "/use-cases/agencies",
    "/use-cases/small-businesses",
    "/about",
    "/contact",
    "/help",
    "/privacy",
    "/terms",
    "/cookies",
    "/security"
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date("2026-12-04T00:00:00.000Z"),
    changeFrequency: route === "" || route === "/pricing" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route === "/pricing" ? 0.9 : 0.7
  }));
}
