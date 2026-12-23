import type { Metadata } from "next";
import { giftBook } from "./genrank";
import { hitsOf } from "./odds";
import { plain } from "./shape";
import { giftVerdict, topic } from "./verdict";
import { giftPath, josa } from "./words";

/** 그 선물이 나온 질문들. 골라 온 질문(from)을 맨 앞에 두고, 없으면 가장 겹치기 쉬운 질문부터 */
export async function giftHits(slug: string, from?: string) {
  const book = await giftBook();
  return { book, hits: hitsOf(book, slug).sort((a, b) => Number(b.q.slug === from) - Number(a.q.slug === from)) };
}

export async function giftMeta(slug: string, from?: string): Promise<Metadata> {
  const hit = (await giftHits(slug, from)).hits[0];
  if (!hit) return {};
  const v = giftVerdict(hit.gift, hit.q);
  return { title: v.title, description: `${plain(hit.gift.name)}: ${josa(topic(hit.q.text), "을", "를")} 물었을 때, ${v.lead}`, alternates: { canonical: giftPath(hit.gift.slug) } };
}
