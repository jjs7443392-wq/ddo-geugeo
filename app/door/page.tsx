import type { Metadata } from "next";
import Link from "next/link";
import { Going } from "@/components/Going";
import { House } from "@/components/House";
import { Nobody } from "@/components/Nobody";
import { Foot, Top } from "@/components/Top";
import { Weeks } from "@/components/Weeks";
import { today } from "@/lib/dates";
import { giftBook, weeksOf } from "@/lib/genrank";
import { redOf } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { brief, gist, roundsOf, type Round } from "@/lib/story";
import { HOME_LINE, topic } from "@/lib/verdict";
import { genrankQuestion, koreanDate } from "@/lib/words";
import "@/app/room.css";
import "@/app/year.css";
import "@/app/door.css";

export const revalidate = 3600;
const [title, description] = ["셋이 저마다 AI에게 물으면 장롱 문이 닫힐까", "형제 셋이 서로 다른 AI에게 엄마 선물을 물었을 때 몇 번이나 같은 상자를 들고 오는지, 지난 아홉 주의 답으로 세어 봅니다."];
export const metadata: Metadata = { title, description, alternates: { canonical: "/door" }, openGraph: { title, description, url: "/door" } };

/** 첫 추천을 아는 AI가 이만큼은 되어야 겹치는지 한 줄로 말한다 */
const KNOWN = 4;

/** 엄마 장롱: 남매가 저마다 AI에게 물어 온 상자를 넣고 문을 닫아 본다 */
export default async function Door() {
  const book = await giftBook();
  const red = redOf(book);
  const { week, questions, talk, gaps = [], waiting } = book;
  const rounds = roundsOf(book);
  const mom = questions.find((q) => q.slug === PARENTS);
  const weeks = mom ? await weeksOf(mom, week) : [];
  const rows = rounds.filter((r) => r.heard.length >= KNOWN);
  const rest = questions.filter((q) => !rows.some((r) => r.q === q.slug));

  return (
    <>
      <House weeks={weeks} rounds={rounds} week={week} title={HOME_LINE} top={<Top />} red={red} now={today()} />
      <main className="page">
        {waiting && <p className="late" role="status">가장 새 답을 아직 받지 못해 {koreanDate(week)} 주의 답으로 보여 드립니다. 새 답이 오면 저절로 바뀝니다.</p>}
        {rows.length > 0 && (
          <section className="gist">
            <h2>엄마 선물은 이렇게 겹칩니다</h2>
            <p>빨간 상자는 AI 여러 곳이 맨 먼저 권한 이름입니다.{rows.some((r) => r.heard.length < r.asked) && " 첫 추천이 기록에 없는 답은 뺐습니다."}</p>
            <ul>{rows.map((r) => <Row key={r.q} round={r} week={week} />)}</ul>
            {rest.length > 0 && (
              <details>
                <summary>개업, 집들이, 아이 선물까지 {rest.length}가지 더 보기</summary>
                <ul className="plain">{rest.map((q) => <li key={q.slug}><Link href={`/q/${encodeURIComponent(q.slug)}`}>{topic(q.text)} <Going /></Link></li>)}</ul>
                {gaps.length > 0 && <p className="fine">선물 질문 {gaps.length}개는 이 주의 답을 받지 못해 빠져 있습니다.</p>}
              </details>
            )}
          </section>
        )}
        {rounds[0] && <Weeks list={weeks} slug={rounds[0].q} week={week} />}
        {talk && <Nobody reading={talk} questions={questions.map(({ slug, text }) => ({ slug, text }))} week={week} />}
      </main>
      <Foot week={week} />
    </>
  );
}

/** 물은 것 하나에 상자 하나. 여러 곳이 같은 이름이면 빨간 상자에 그 이름을 적는다 */
function Row({ round, week }: { round: Round; week: string }) {
  const { label } = gist(round);
  return (
    <li>
      <Link href={`/q/${encodeURIComponent(round.q)}`}>
        <span className="mini" aria-hidden="true"><img src={`/clay/box-${label ? "red" : "teal"}.webp`} width={480} height={153} loading="lazy" alt="" /><i>{label ?? "저마다"}</i></span>
        <span><b>{round.ask}</b> {brief(round)} <Going /></span>
      </Link>
      <a className="src" href={genrankQuestion(round.q)} target="_blank" rel="noreferrer" aria-label={`GenRank.com에서 ${round.ask} 답 보기, ${koreanDate(week)} 주`}>원래 답</a>
    </li>
  );
}
