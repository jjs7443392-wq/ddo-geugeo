import type { Dose } from "@/lib/dose";
import { From } from "./From";

/** 상자의 크기와 그것을 말한 AI, 그 답이 달린 GenRank.com 질문. 크기는 건강 선물 질문에서 나올 때가 많아 부모님 선물 질문으로 잇지 않는다 */
export function Sizes({ dose, week }: { dose: Dose | null; week: string }) {
  // 같은 질문도 주가 다르면 따로 적는다. 같은 주의 같은 AI가 거듭 말한 크기는 한 번만.
  const sources = new Map<string, { slug: string; week: string; count: number; ais: Set<string> }>();
  for (const p of dose?.packs ?? []) {
    const when = p.week ?? week;
    const key = `${p.slug}/${when}/${p.count}`;
    const row = sources.get(key) ?? { slug: p.slug, week: when, count: p.count, ais: new Set<string>() };
    row.ais.add(p.ai);
    sources.set(key, row);
  }
  return <>{[...sources].map(([key, row]) => (
    <span className="size-source" key={key}>
      {row.count}포 · {[...row.ais].join(", ")} 답 <From slug={row.slug} week={row.week} />
    </span>
  ))}</>;
}
