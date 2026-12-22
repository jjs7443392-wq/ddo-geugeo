import Link from "next/link";
import { afterVerdict } from "@/lib/verdict";
import type { Gift, Question } from "@/lib/types";
import { plain } from "@/lib/shape";
import { giftPath } from "@/lib/words";
import { ClaimButton } from "./ClaimButton";
import { From } from "./From";

/** 한 사람이 이 선물을 맡은 다음에 겹칠 이름까지 미리 알려 준다 */
export function After({ gift, q, week, claim = false }: { gift: Gift; q: Question; week: string; claim?: boolean }) {
  const { title, lead, next } = afterVerdict(gift, q);
  return (
    <section className="after">
      <h2>{title}</h2>
      <p>{lead} <From slug={q.slug} week={week} /></p>
      {(claim || next.length > 0) && (
        <div className="acts">
          {claim && <ClaimButton gift={gift.name} occasion={q.occasion} label={`${plain(gift.name)} 찜하기`} />}
          {next.slice(0, 3).map((g) => <Link className="sub" key={g.id} href={giftPath(g.slug, q.slug)}>{plain(g.name)} 보기</Link>)}
        </div>
      )}
    </section>
  );
}
