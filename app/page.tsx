import type { Metadata } from "next";
import Link from "next/link";
import { Bricks } from "@/components/Bricks";
import { From } from "@/components/From";
import { Going } from "@/components/Going";
import { Saved } from "@/components/Saved";
import { Search } from "@/components/Search";
import { boxesOf, Stage } from "@/components/Stage";
import { Foot, Top } from "@/components/Top";
import { giftBook } from "@/lib/genrank";
import { cases } from "@/lib/odds";
import { firstBy, head, plain } from "@/lib/shape";
import { OCCASIONS, type Question } from "@/lib/types";
import { homeTitle, leadOf, topic } from "@/lib/verdict";
import { genrankQuestion, koreanDate, names } from "@/lib/words";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

const TITLE: Record<string, string> = { 부모님: "부모님께", 개업: "개업한 집에", 집들이: "집들이에", 명절: "명절에", 아이: "아이에게", 누구에게나: "누구에게나" };

export default async function Home() {
  const { week, questions } = await giftBook();
  const lead = leadOf(questions)!;
  const top = head(lead);
  const name = plain(top.name);
  const all = firstBy(top) === lead.ais.length;
  // 모두가 맨 먼저 권한 선물과, 셋이 서로 다른 AI에게 물었을 때 겹치는 경우를 모든 질문에서 센 값
  const same = [...new Set(questions.filter((q) => q.ais.length > 3 && firstBy(head(q)) === q.ais.length).map((q) => plain(head(q).name)))];
  const each = questions.map((q) => ({ q, ...cases(q, 3) }));
  const three = each.reduce((a, c) => ({ all: a.all + c.all, hit: a.hit + c.hit }), { all: 0, hit: 0 });
  // 겹침이 몰린 곳: 셋이 어떻게 물어도 첫 추천이 겹치는 질문
  const sure = each.filter((c) => c.all > 1 && c.hit === c.all);
  // 엄마 선물을 앞에 두고, 겹치기 쉬운 이름부터
  const often = questions.slice(0, 6).sort((a, b) => Number(b.occasion === "부모님") - Number(a.occasion === "부모님"));
  const examples = [...new Map(often.map((q) => [head(q).slug, { ...head(q), q: q.slug }])).values()].filter((g) => plain(g.name).length < 7).slice(0, 4);

  return (
    <>
      <div className="room">
        <Top />
        <div className="hero">
          <h1>{homeTitle(lead)}</h1>
          <p className="lead">형도 누나도 AI에게 물었다면 같은 이름을 먼저 들었을 수 있습니다. 사려는 선물이 겹치는지 보고, 식구끼리 찜해 두세요. <From slug={lead.slug} week={week} /></p>
          <Search examples={examples} />
          <p className="links"><Link href="/family">살 것을 정했으면 식구끼리 찜하기</Link></p>
        </div>
        <Stage
          boxes={boxesOf(top, lead)}
          mood={all ? "blank" : "side"}
          alt={`엄마 장롱에 ${name} 상자 ${top.said.length}개가 쌓여 있고, 상자마다 그걸 권한 AI 이름이 적혀 있습니다`}
        />
      </div>
      <main className="page">
        <Saved />
        <section className="menu">
          <h2>{same.length ? `AI마다 똑같이 맨 먼저 권한 선물은 ${names(same)}입니다` : "선물마다 겹치는 정도가 다릅니다"}</h2>
          <p>
            선물 질문 {questions.length}개에서 셋이 서로 다른 AI에게 묻는 {three.all}가지를 모두 셌습니다. 그중 {three.hit}가지에서 첫 추천이 겹쳤{sure.length > 1 ? `는데, ${sure.reduce((n, c) => n + c.hit, 0)}가지가 ${names([...new Set(sure.map((c) => plain(head(c.q).name)))])}부터 권한 질문 ${sure.length}개에 몰려 있습니다.` : "습니다."} 빨간 칸은 그 이름을 맨 먼저 말한 AI, 노란 칸은 뒤에 말한 AI입니다.{" "}
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com</a> {koreanDate(week)} 주의 답입니다.
          </p>
          {OCCASIONS.map((o) => {
            const list = questions.filter((q) => q.occasion === o);
            return list.length === 0 ? null : (
              <div className="group" key={o}>
                <h3>{TITLE[o]}</h3>
                <ul>{list.map((q) => <Row key={q.slug} q={q} />)}</ul>
              </div>
            );
          })}
        </section>
        <section className="how">
          <div>
            <h2>누나가 먼저 찜하면 나는 다른 걸 고릅니다</h2>
            <p>찜 목록 주소를 단톡방에 보내고, 식구가 찜해서 다시 보낸 주소를 열면 고른 선물이 한 장롱에 모입니다. 가입은 없습니다. 음력 생신은 앞으로 5년치를 양력으로 바꿔 휴대폰 달력에 넣어 드립니다.</p>
            <Link href="/family" className="main">찜 목록 만들기</Link>
          </div>
          <div className="pair" aria-hidden="true">
            <img src="/clay/sis-smile.webp" width={400} height={736} alt="" />
            <img src="/clay/son-side.webp" width={400} height={695} alt="" />
          </div>
        </section>
      </main>
      <Foot week={week} />
    </>
  );
}

function Row({ q }: { q: Question }) {
  const top = head(q);
  return (
    <li>
      <Link href={`/q/${encodeURIComponent(q.slug)}`}>
        <span>{topic(q.text)}</span>
        <b>{plain(top.name)}</b>
        <Bricks said={top.said.length} asked={q.ais.length} first={firstBy(top)} />
        <Going />
      </Link>
      <a className="src" href={genrankQuestion(q.slug)} target="_blank" rel="noreferrer" aria-label={`GenRank.com에서 ${topic(q.text)} 답 보기`}>원래 답</a>
    </li>
  );
}
