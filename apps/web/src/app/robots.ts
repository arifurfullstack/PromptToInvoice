import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.APP_URL || "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/features",
          "/how-it-works",
          "/pricing",
          "/use-cases/",
          "/about",
          "/contact",
          "/help",
          "/privacy",
          "/terms",
          "/cookies",
          "/security"
        ],
        disallow: [
          "/w/",
          "/admin",
          "/admin-login",
          "/i/",
          "/api/",
          "/login",
          "/register",
          "/verify-email",
          "/forgot-password",
          "/reset-password",
          "/onboarding",
          "/select-workspace",
          "/invite/"
        ]
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`
  };
}
