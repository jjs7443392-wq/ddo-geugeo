import type { MetadataRoute } from "next";
import { giftBook } from "@/lib/genrank";
import { packOf } from "@/lib/dose";
import { calendarPath, redOf, START } from "@/lib/hongsam";
import { SITE } from "@/lib/words";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const book = await giftBook();
  const { week, questions } = book;
  const page = (path: string, priority: number) => ({ url: `${SITE}${path}`, lastModified: week, changeFrequency: "weekly" as const, priority });
  const names = new Set(questions.flatMap((q) => q.gifts.filter((g) => g.said.length > 1).map((g) => g.slug)));
  return [
    page("/", 1),
    page("/door", 0.9),
    page("/family", 0.8),
    ...(redOf(book) ? [page(calendarPath({ ...START, pack: packOf(book.dose) }), 0.8)] : []),
    ...questions.map((q) => page(`/q/${encodeURIComponent(q.slug)}`, 0.8)),
    ...[...names].map((slug) => page(`/g/${encodeURIComponent(slug)}`, 0.5)),
  ];
}
