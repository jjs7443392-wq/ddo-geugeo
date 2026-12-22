import type { MetadataRoute } from "next";
import { giftBook } from "@/lib/genrank";
import { SITE } from "@/lib/words";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { week, questions } = await giftBook();
  const page = (path: string, priority: number) => ({ url: `${SITE}${path}`, lastModified: week, changeFrequency: "weekly" as const, priority });
  const names = new Set(questions.flatMap((q) => q.gifts.filter((g) => g.said.length > 1).map((g) => g.slug)));
  return [
    page("/", 1),
    page("/family", 0.8),
    ...questions.map((q) => page(`/q/${encodeURIComponent(q.slug)}`, 0.8)),
    ...[...names].map((slug) => page(`/g/${encodeURIComponent(slug)}`, 0.5)),
  ];
}
