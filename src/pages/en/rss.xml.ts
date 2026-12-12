import type { APIRoute } from "astro";
import { buildLocaleRssResponse } from "@/lib/seo/rss";

export const GET: APIRoute = ({ site }) => buildLocaleRssResponse("en", site);
