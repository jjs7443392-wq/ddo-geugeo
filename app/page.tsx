import type { Metadata } from "next";
import Link from "next/link";
import { Going } from "@/components/Going";
import { Again } from "@/components/MyList";
import { House } from "@/components/House";
import { Nobody } from "@/components/Nobody";
import { Search } from "@/components/Search";
import { Foot, Top } from "@/components/Top";
import { Weeks } from "@/components/Weeks";
import { today } from "@/lib/dates";
import { giftBook, weeksOf } from "@/lib/genrank";
import { redOf } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { brief, gist, roundsOf, type Round } from "@/lib/story";
import { HOME_LINE, topic } from "@/lib/verdict";
import { plain } from "@/lib/shape";
import { genrankQuestion, koreanDate, withKind } from "@/lib/words";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** 첫 추천을 아는 AI가 이만큼은 되어야 겹치는지 한 줄로 말한다 */
const KNOWN = 4;

export default async function Home() {
  const book = await giftBook();
  const red = redOf(book);
  const { week, questions, talk, gaps = [], waiting } = book;
  const rounds = roundsOf(book);
  const mom = questions.find((q) => q.slug === PARENTS);
  const weeks = mom ? await weeksOf(mom, week) : [];
  const rows = rounds.filter((r) => r.heard.length >= KNOWN);
  const rest = questions.filter((q) => !rows.some((r) => r.q === q.slug));
  // 찾기 보기: 첫 추천이 겹친 이름과, 정관장을 맡고 나면 앞에 오는 이름
  const tops = rounds.flatMap((r) => {
    const top = r.heard.find((h) => h.gift === gist(r).label);
    return top ? [{ name: top.gift, slug: top.slug, q: r.q }] : [];
  });
  const then = questions.find((q) => q.slug === rounds[0]?.q)?.gifts.find((g) => g.kinds?.[0] === "안마기");
  const examples = [...tops.slice(0, 2), ...(then ? [{ name: withKind(plain(then.name), then.kinds).replace(/\((.*)\)/, " $1"), slug: then.slug, q: rounds[0]!.q }] : [])];

  return (
    <>
      <House weeks={weeks} rounds={rounds} week={week} title={HOME_LINE} top={<Top />} red={red} now={today()} />
      <Again born={!!red} />
      <main className="page">
        {waiting && <p className="late" role="status">가장 새 답을 아직 받지 못해 {koreanDate(week)} 주의 답으로 보여 드립니다. 새 답이 오면 저절로 바뀝니다.</p>}
        {/* 할 일이 먼저다: 찾아서 찜하기, 다른 선물 둘러보기, 그다음에 왜 그런지 */}
        <section className="own">
          <h2>사려는 선물이 따로 있나요?</h2>
          <p>적어 보면 다른 식구도 AI에게서 같은 이름을 들었을지 보이고, 그 자리에서 찜할 수 있습니다.</p>
          <Search examples={examples} />
        </section>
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
