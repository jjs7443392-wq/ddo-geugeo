import type { Gift, Question } from "@/lib/types";
import { genrankQuestion, koreanDate } from "@/lib/words";

const ORDER = ["", "맨 먼저", "두 번째로", "세 번째로", "네 번째로", "다섯 번째로"];

/** 어느 AI가 몇 번째로 말했고 뭐라고 했는지, 그 답에 딸린 참고 링크는 무엇인지 */
export function Evidence({ gift, q, week }: { gift: Gift; q: Question; week: string }) {
  const said = [...gift.said].sort((a, b) => a.rank - b.rank);
  return (
    <section className="evidence">
      <h2>“{q.text}”</h2>
      <p>{koreanDate(week)}에 시작한 주에 이렇게 물었을 때 나온 답입니다.</p>
      <ul>
        {said.map((s) => {
          const ai = q.ais.find((a) => a.id === s.ai);
          if (!ai) return null;
          return (
            <li key={s.ai}>
              <p><b>{ai.label}</b> {ORDER[s.rank] ?? `${s.rank}번째로`} 말함</p>
              {s.why && <blockquote>{s.why}</blockquote>}
              {ai.sources.length > 0 && (
                <details>
                  <summary>참고한 글</summary>
                  <ul>
                    {ai.sources.map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noreferrer nofollow">{c.title}</a> <small>{c.domain}</small></li>)}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ul>
      <p className="links">
        <a href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer">GenRank.com에서 이 질문 보기</a>
      </p>
    </section>
  );
}
