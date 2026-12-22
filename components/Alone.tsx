import Link from "next/link";
import { alone } from "@/lib/odds";
import { plain } from "@/lib/shape";
import type { Gift, Question } from "@/lib/types";
import { askedOf } from "@/lib/verdict";
import { giftPath } from "@/lib/words";
import { ClaimButton } from "./ClaimButton";
import { From } from "./From";

const SHOWN = 5;

/** AI 한 곳만 말한 선물. 브랜드나 첫 낱말이 같은 이름을 다른 AI가 말했으면 뺀다. 이유가 붙은 것부터 */
export const aloneIn = (q: Question, except?: string) =>
  q.gifts.filter((g) => g.id !== except && alone(q, g)).sort((a, b) => Number(!!b.said[0]?.why) - Number(!!a.said[0]?.why));

export function Alone({ q, week, except }: { q: Question; week: string; except?: string }) {
  const gifts = aloneIn(q, except);
  if (gifts.length === 0) return null;
  const row = (g: Gift) => (
    <li key={g.id}>
      <div>
        <Link href={giftPath(g.slug, q.slug)}>{plain(g.name)}</Link>
        <p>
          {g.said[0]?.why ? `“${g.said[0].why}” ` : ""}
          <small>{q.ais.find((a) => a.id === g.said[0]?.ai)?.label}만 말함</small>
        </p>
      </div>
      <ClaimButton gift={g.name} occasion={q.occasion} quiet />
    </li>
  );
  return (
    <section className="alone" id="alone">
      <h2>한 곳만 말한 선물</h2>
      <p>{askedOf(q)} 가운데 한 곳의 답에만 나온 이름입니다. 브랜드처럼 첫 낱말이 같은 이름을 다른 곳도 말했으면 뺐습니다. 골랐으면 찜해서 식구들에게 알려 두세요. <From slug={q.slug} week={week} /></p>
      <ul>{gifts.slice(0, SHOWN).map(row)}</ul>
      {gifts.length > SHOWN && (
        <details>
          <summary>{gifts.length - SHOWN}개 더 보기</summary>
          <ul>{gifts.slice(SHOWN).map(row)}</ul>
        </details>
      )}
    </section>
  );
}
