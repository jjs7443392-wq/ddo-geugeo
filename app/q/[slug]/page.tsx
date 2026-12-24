import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { After } from "@/components/After";
import { Alone, aloneIn } from "@/components/Alone";
import { Bricks, Weeks } from "@/components/Bricks";
import { From } from "@/components/From";
import { Going } from "@/components/Going";
import { Overlap } from "@/components/Overlap";
import { Search } from "@/components/Search";
import { boxesOf, Stage } from "@/components/Stage";
import { Foot, Top } from "@/components/Top";
import { doorBy } from "@/lib/door";
import { giftBook, trailsOf } from "@/lib/genrank";
import { shared } from "@/lib/odds";
import { firstBy, head, plain } from "@/lib/shape";
import { readingOf } from "@/lib/silence";
import { questionVerdict, topic } from "@/lib/verdict";
import { genrankQuestion, giftPath, koreanDate } from "@/lib/words";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

async function load({ params }: Props) {
  const slug = decodeURIComponent((await params).slug);
  const book = await giftBook();
  return { book, q: book.questions.find((q) => q.slug === slug) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { q } = await load(props);
  if (!q) return {};
  const v = questionVerdict(q);
  return { title: `${topic(q.text)}: ${v.title}`, description: `${v.lead} AI 한 곳만 말한 선물 ${aloneIn(q).length}가지도 함께 봅니다.`, alternates: { canonical: `/q/${encodeURIComponent(q.slug)}` } };
}

export default async function QuestionPage(props: Props) {
  const { book, q } = await load(props);
  if (!q) notFound();
  const v = questionVerdict(q);
  const top = head(q);
  const counts = (await trailsOf(q.slug, book.week))?.[top.id];
  const plants = q.occasion === "개업";
  const ranked = shared(q);
  const next = book.questions.filter((o) => o.slug !== q.slug && o.occasion === q.occasion).slice(0, 4);

  return (
    <>
      <div className="room">
        <Top />
        <div className="hero">
          <p className="asked">“{q.text}”</p>
          <h1>{v.title}</h1>
          <p className="lead">{v.lead}</p>
          <p className="links">
            {aloneIn(q).length > 0 && <a href="#alone">한 곳만 말한 선물 보기</a>}
            <a href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer">{koreanDate(book.week)} 주 원래 답</a>
          </p>
        </div>
        <Stage
          scene={plants ? "pots" : "cabinet"}
          person={plants ? "son" : "mom"}
          boxes={boxesOf(top, q)}
          mood={v.mood}
          door={doorBy(firstBy(top), v.mood)}
          alt={`${plain(top.name)} ${top.said.length}개가 쌓여 있고 하나마다 그걸 권한 AI 이름이 적혀 있습니다`}
        />
      </div>
      <main className="page">
        <Overlap q={q} week={book.week} lines={book.talk && readingOf(book.talk, q.slug)} />
        {firstBy(top) > 1 && <After gift={top} q={q} week={book.week} claim />}
        {ranked.length > 0 && (
          <section className="ranking">
            <h2>겹치기 쉬운 순서</h2>
            <p>빨간 칸은 그 이름을 맨 먼저 말한 AI, 노란 칸은 뒤에 말한 AI입니다. <From slug={q.slug} week={book.week} /></p>
            <ol>
              {ranked.map((g) => (
                <li key={g.id}>
                  <Link href={giftPath(g.slug, q.slug)}>
                    <span>{plain(g.name)} <Going /></span>
                    <Bricks said={g.said.length} asked={q.ais.length} first={firstBy(g)} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
        <Alone q={q} week={book.week} />
        {counts && <Weeks name={plain(top.name)} slug={top.slug} counts={counts} />}
        <section className="again">
          <h2>다른 걸 생각하고 계신가요?</h2>
          <Search />
          {next.length > 0 && <ul className="plain">{next.map((o) => <li key={o.slug}><Link href={`/q/${encodeURIComponent(o.slug)}`}>{topic(o.text)} <Going /></Link></li>)}</ul>}
        </section>
      </main>
      <Foot week={book.week} />
    </>
  );
}
