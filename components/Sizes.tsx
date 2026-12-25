import type { Dose } from "@/lib/dose";
import { sizeLine } from "@/lib/shake";
import { From } from "./From";

/** 상자의 크기와 그것을 말한 AI, 그 답이 달린 GenRank.com 질문. 크기는 건강 선물 질문에서 나올 때가 많아 부모님 선물 질문으로 잇지 않는다 */
export function Sizes({ dose, week, bare }: { dose: Dose | null; week: string; /** 앞글이 크기와 AI를 벌써 말했으면 링크만 */ bare?: boolean }) {
  const line = sizeLine(dose);
  if (!dose || !line) return null;
  return <>{bare ? "" : `${line} `}{[...new Set(dose.packs.map((p) => p.slug))].map((slug) => <span key={slug}><From slug={slug} week={week} /> </span>)}</>;
}
