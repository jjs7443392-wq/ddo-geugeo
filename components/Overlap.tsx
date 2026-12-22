import { caseList, nearBrands, unsure } from "@/lib/odds";
import type { Question } from "@/lib/types";
import { topic } from "@/lib/verdict";
import { genrankQuestion, josa, koreanDate } from "@/lib/words";
import { Odds } from "./Odds";

/** 겹치는 경우를 센 값과, 무엇으로 셌고 무엇을 뺐는지 */
export function Overlap({ q, week }: { q: Question; week: string }) {
  const left = unsure(q);
  return (
    <Odds list={caseList(q)} brands={nearBrands(q)} among={left.length ? q.ais.length - left.length : undefined}>
      <a href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer">GenRank.com {koreanDate(week)} 주</a>에 “{topic(q.text)}”{josa(topic(q.text), "을", "를").slice(topic(q.text).length)} 물은 답으로 셌습니다.
      {left.length > 0 && ` 맨 먼저 말한 이름이 기록에 없는 ${left.join(", ")}의 답은 뺐습니다.`}
      {q.silent.length > 0 && ` ${q.silent.join(", ")}의 답에는 기록된 이름이 없어 넣지 않았습니다.`}
    </Odds>
  );
}
