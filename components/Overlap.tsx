import Link from "next/link";
import { caseList, nearBrands, unsure } from "@/lib/odds";
import type { Line } from "@/lib/silence";
import type { Question } from "@/lib/types";
import { topic } from "@/lib/verdict";
import { genrankQuestion, josa, koreanDate } from "@/lib/words";
import { Odds } from "./Odds";

/** 겹치는 경우를 센 값과, 무엇으로 셌고 무엇을 뺐는지 */
export function Overlap({ q, week, lines }: { q: Question; week: string; /** 이 질문의 답에서 고른 문장. 답 원문을 읽지 못한 주에는 없다 */ lines?: Line[] }) {
  const left = unsure(q);
  return (
    <Odds list={caseList(q)} brands={nearBrands(q)} among={left.length ? q.ais.length - left.length : undefined}>
      <a href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer">GenRank.com {koreanDate(week)} 주</a>에 “{topic(q.text)}”{josa(topic(q.text), "을", "를").slice(topic(q.text).length)} 물은 답으로 셌습니다.
      {left.length > 0 && ` 맨 먼저 말한 이름이 기록에 없는 ${left.join(", ")}의 답은 뺐습니다.`}
      {q.silent.length > 0 && ` ${q.silent.join(", ")}의 답에는 기록된 이름이 없어 넣지 않았습니다.`}
      {lines && !lines.some((l) => l.talk === "people" || l.talk === "unsure") && <> 이 답들에도 다른 식구가 같은 걸 살 수 있다는 말은 없었습니다. <Link href="/door#nobody">어떻게 셌는지 보기</Link></>}
    </Odds>
  );
}
