import type { MetadataRoute } from "next";
import { APP_ORIGIN } from "@/lib/urls";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/s/", "/claim/", "/api/", "/dashboard", "/manage/", "/portal", "/ghl", "/remove/", "/report/", "/admin"],
    },
    host: APP_ORIGIN,
  };
}
