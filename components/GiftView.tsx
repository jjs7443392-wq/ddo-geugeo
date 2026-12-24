import Link from "next/link";
import { notFound } from "next/navigation";
import { doorBy } from "@/lib/door";
import { trailsOf } from "@/lib/genrank";
import { giftHits } from "@/lib/gift";
import { alone } from "@/lib/odds";
import { firstBy, plain } from "@/lib/shape";
import { giftVerdict, topic } from "@/lib/verdict";
import { After } from "./After";
import { Alone, aloneIn } from "./Alone";
import { Bricks, Weeks } from "./Bricks";
import { ClaimButton } from "./ClaimButton";
import { Evidence } from "./Evidence";
import { From } from "./From";
import { Overlap } from "./Overlap";
import { Search } from "./Search";
import { boxesOf, Stage } from "./Stage";
import { Foot, Top } from "./Top";

/** 선물 하나의 화면. 골라 온 질문이 있으면 그 질문의 수와 출처, 찜 목록으로 보여 준다. */
export async function GiftView({ slug, from }: { slug: string; from?: string }) {
  const { book, hits } = await giftHits(slug, from);
  const hit = hits[0];
  if (!hit) notFound();
  const { gift, q } = hit;
  const name = plain(gift.name);
  const v = giftVerdict(gift, q);
  const counts = (await trailsOf(q.slug, book.week))?.[gift.id];
  const plants = q.occasion === "개업";

  return (
    <>
      <div className="room">
        <Top />
        <div className="hero">
          <h1>{v.title}</h1>
          <p className="lead">{v.lead} <From slug={q.slug} week={book.week} /></p>
          <div className="acts">
            <ClaimButton gift={gift.name} occasion={q.occasion} />
            {!alone(q, gift) && aloneIn(q, gift.id).length > 0 && <a className="sub" href="#alone">한 곳만 말한 걸로 바꾸기</a>}
          </div>
        </div>
        <Stage
          scene={plants ? "pots" : "cabinet"}
          person={plants ? "son" : "mom"}
          boxes={boxesOf(gift, q)}
          mood={v.mood}
          door={doorBy(firstBy(gift), v.mood)}
          alt={`${name} ${gift.said.length}개가 쌓여 있고 하나마다 그걸 권한 AI 이름이 적혀 있습니다`}
        />
      </div>
      <main className="page">
        {firstBy(gift) > 1 && <Overlap q={q} week={book.week} />}
        {firstBy(gift) > 1 && <After gift={gift} q={q} week={book.week} />}
        <Evidence gift={gift} q={q} week={book.week} />
        {counts && <Weeks name={name} slug={gift.slug} counts={counts} />}
        <Alone q={q} week={book.week} except={gift.id} />
        <section className="again">
          <h2>사기 전에</h2>
          <ul className="plain">
            <li><a href={`https://search.shopping.naver.com/search/all?query=${encodeURIComponent(name)}`} target="_blank" rel="noreferrer">{name} 값 찾아보기</a></li>
            <li><Link href={`/q/${encodeURIComponent(q.slug)}`}>{topic(q.text)}, 겹치기 쉬운 순서</Link></li>
            {hits.slice(1, 4).map((h) => (
              <li key={h.q.slug} className="also">
                <Link href={`/q/${encodeURIComponent(h.q.slug)}`}>{topic(h.q.text)}에도 나옵니다</Link> <Bricks said={h.gift.said.length} asked={h.q.ais.length} first={firstBy(h.gift)} /> <From slug={h.q.slug} week={book.week} />
              </li>
            ))}
          </ul>
          <Search label="다른 선물도 열어 보기" />
        </section>
      </main>
      <Foot week={book.week} />
    </>
  );
}
