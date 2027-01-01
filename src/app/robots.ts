import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/privacy", "/terms"],
        disallow: [
          "/api/",
          "/dashboard",
          "/resume",
          "/job-match",
          "/cover-letter",
          "/interview",
          "/linkedin",
          "/career-roadmap",
          "/tracker",
          "/settings",
          "/upgrade",
          "/sso-callback",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
