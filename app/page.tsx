import type { Metadata } from "next";
import Link from "next/link";
import { From, Record } from "@/components/From";
import { Going } from "@/components/Going";
import { Sizes } from "@/components/Sizes";
import { Again } from "@/components/MyList";
import { Search } from "@/components/Search";
import { Shake } from "@/components/Shake";
import { Foot, Top } from "@/components/Top";
import { today } from "@/lib/dates";
import { packOf } from "@/lib/dose";
import { giftBook, sizesOf, weeksOf } from "@/lib/genrank";
import { calendarPath, givenName, ORDER, redOf, START, usualGap } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { plain } from "@/lib/shape";
import { answersOf, silent } from "@/lib/silence";
import { careLine, leftLead, stillLine, sumLeft } from "@/lib/left";
import { boxOf, sample, sizesSaid, sizesApart, sizesLine } from "@/lib/shake";
import { ahead, gist, KNOWN, roundsOf } from "@/lib/story";
import { ENOUGH, tally, tenth } from "@/lib/weeks";
import { shortLabel, topic } from "@/lib/verdict";
import { ko, koreanDate, whole, withKind } from "@/lib/words";
import "@/app/shake.css";

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const book = await giftBook();
  const red = redOf(book);
  const { week, questions, talk, waiting } = book;
  const rounds = roundsOf(book);
  const mom = questions.find((q) => q.slug === PARENTS);
  const now = today();
  // 한도를 아끼려고 지난 주를 받기 전에 상자의 크기부터 정한다
  const dose = await sizesOf(book, now);
  const weeks = mom ? await weeksOf(mom, week, book.left) : [];
  const sum = tally(weeks);
  const often = weeks.length >= ENOUGH ? tenth(sum) : null;
  // 홍삼을 말한 답과, 지난번 것이 남았는지까지 말한 답
  const kept = sumLeft(weeks, ENOUGH);
  const never = leftLead(kept);
  const still = stillLine(kept);
  const care = careLine(kept);
  const firstOf = (w: string, ai: string) => weeks.find((x) => x.week === w)?.said.find((s) => s.ai === ai)?.gift;
  // 달력이 세는 상자의 크기가 나온 답
  const said = red?.dose.packs.find((p) => p.count === packOf(red.dose));
  const given = sample(dose, now);
  const box = boxOf(given, null, now);
  const counts = new Set(sizesSaid(dose).map((p) => p.count));
  const boxDose = dose && { ...dose, packs: dose.packs.filter((p) => counts.has(p.count)) };
  const sizes = sizesLine(dose, given, now);
  const [day, there] = [givenName(given), box.next];
  const counted = box.left === 0
    ? `${day}에 셋이 드린 홍삼은 ${koreanDate(box.last)}에 다 드셨습니다`
    : `${day}에 셋이 드린 홍삼, 오늘 ${box.left}포가 남았고 ${there?.left ? `${there.name}에도 ${there.left}포가 남습니다` : `${there?.name ?? "다음"} 전에 다 드십니다`}`;
  // 엄마 선물을 물은 이 주의 답에서 맨 먼저 나온 이름
  const first = rounds.find((r) => r.q === PARENTS);
  const rows = rounds.filter((r) => r.q !== PARENTS && r.heard.length >= KNOWN);
  const rest = questions.filter((q) => q.slug !== PARENTS && !rows.some((r) => r.q === q.slug));
  // 찾기 보기: 첫 추천이 겹친 이름과, 정관장을 맡고 나면 앞에 오는 이름
  const tops = rounds.flatMap((r) => {
    const top = r.heard.find((h) => h.gift === gist(r).label);
    return top ? [{ name: top.gift, slug: top.slug, q: r.q }] : [];
  });
  const then = questions.find((q) => q.slug === rounds[0]?.q)?.gifts.find((g) => g.kinds?.[0] === "안마기");
  const examples = [...tops.slice(0, 2), ...(then ? [{ name: withKind(plain(then.name), then.kinds).replace(/\((.*)\)/, " $1"), slug: then.slug, q: rounds[0]!.q }] : [])];

  return (
    <>
      <Shake dose={dose} gift={red?.gift ?? "홍삼"} next={red && first ? (first.next[first.heard.find((h) => h.gift === red.gift)?.slug ?? ""] ?? null) : null} ahead={red && first ? ahead(first) : null} never={kept && never ? { lead: never, since: kept.since } : null} odds={weeks.length >= ENOUGH ? { hit: sum.hit, all: sum.all, since: weeks[0]!.week } : null} week={week} top={<Top />} now={now} />
      <Again born={!!red} left={box.left} />
      <main className="page">
        <noscript><p><b>자바스크립트가 꺼져 있어 상자를 흔들 수 없습니다. 센 값은 아래에 글로도 적어 두었습니다.</b></p></noscript>
        {waiting && <p className="late" role="status">가장 새 답을 아직 받지 못해 {koreanDate(week)} 주의 답으로 보여 드립니다. 새 답이 오면 저절로 바뀝니다.</p>}
        <section className="own">
          <h2>사려는 선물이 따로 있나요?</h2>
          <p>적어 보면 다른 식구도 AI에게서 같은 이름을 들었을지 보이고, 그 자리에서 찜할 수 있습니다.</p>
          <Search examples={examples} />
        </section>
        <section className="counted">
          <h2>AI 답으로 세어 본 것</h2>
          <ul>
            {kept && (never || care) && (
              <li>
                <b>{never ? `엄마 선물을 물은 답 ${kept.read}편 가운데 ${kept.red}편이 정관장이나 홍삼, 지난번 것이 몇 포 남았는지 보라고 한 답은 ${kept.left}편` : care}</b>
                <span>{ko(kept.weeks)} 주 동안 모인 답을 모두 읽고 셌습니다.{never && care && ` 드시는 약을 살피라고 한 답은 ${kept.cares}편이었습니다.`} <From slug={PARENTS} week={week} since={kept.since} /></span>
                {care && (
                  <details>
                    <summary>약을 살피라고 한 {kept.cares}편의 말 보기</summary>
                    <ul>{kept.meds.map((l) => <li key={l.week + l.ai + l.text}><q>{l.text}</q> <small>{l.ai}, {koreanDate(l.week)} 주</small><From slug={PARENTS} week={l.week} /></li>)}</ul>
                  </details>
                )}
              </li>
            )}
            {box.next && (
              <li>
                <b>{counted}</b>
                <span>{sizes ? `${whole(sizes)} 한 상자가 몇 포인지 AI마다 다르게 답해, 같은 선물인데도 마지막 포가 ${sizesApart(dose, given, now)}일 어긋납니다.` : `하루 한 포씩 ${koreanDate(box.last)}이 마지막 포입니다.`} {counts.size ? <Sizes dose={boxDose} week={week} /> : "한 상자로 볼 크기가 없어 제조사 상품의 30포로 셌습니다."}</span>
              </li>
            )}
            {kept && never && kept.asks > 0 && (
              <li>
                <b>{still ?? `이미 드시거나 쓰는 것부터 보라는 답은 ${kept.asks}편`}</b>
                <span>{still && "확인하라고 하면서 권한 것은 또 그거였습니다. "}<From slug={PARENTS} week={week} since={kept.since} /></span>
                <details>
                  <summary>그 {ko(kept.asks)} 편이 한 말 보기</summary>
                  <ul>{kept.have.map((l) => <li key={l.week + l.ai + l.text}><q>{l.text}</q> <small>{l.ai}, {koreanDate(l.week)} 주{firstOf(l.week, l.ai) && `, 맨 먼저 권한 이름은 ${firstOf(l.week, l.ai)}`}</small><From slug={PARENTS} week={l.week} /></li>)}</ul>
                </details>
              </li>
            )}
            {first && (
              <li>
                <Link href={`/q/${PARENTS}`}><b>엄마 선물을 물으면 맨 먼저 나온 이름</b></Link>
                <span>{first.heard.map((h) => `${shortLabel(h.ai)} ${h.gift}`).join(", ")} <From slug={PARENTS} week={week} /></span>
                <span className="records">{[...new Map(first.heard.map((h) => [h.slug, h.gift]))].map(([slug, name]) => <Record key={slug} slug={slug} name={name} />)}</span>
              </li>
            )}
            {red && (
              <li>
                <Link href={calendarPath({ ...START, pack: packOf(red.dose) })}><b>셋이 한 해 네 번, {packOf(red.dose)}포 상자씩이면 {START.kids * ORDER.length * packOf(red.dose)}일 치</b></Link>
                <span>{usualGap(packOf(red.dose))}. 설, 생신, 어버이날, 추석을 음력까지 맞춰 1년 달력에 한 포씩 칠했습니다.{said && <> {said.ai} 답에 나온 {said.count}포 상자로 셌습니다. <From slug={said.slug} week={said.week ?? week} /></>}</span>
              </li>
            )}
            {often && (
              <li>
                <Link href="/door"><b>형제 셋이 저마다 다른 AI에게 물으면 {often === "모두" ? "늘" : often} 같은 브랜드</b></Link>
                <span>{ko(weeks.length)} 주의 답을 셋씩 짝지은 {sum.all}가지 가운데 {sum.hit}가지입니다. <From slug={PARENTS} week={week} since={weeks[0]!.week} /></span>
              </li>
            )}
            {talk && silent(talk) && (
              <li>
                <Link href="/door#nobody"><b>다른 식구에게 물어보라고 한 답은 {talk.read}편 가운데 {answersOf(talk, "people")}편</b></Link>
                <span>선물을 물은 질문 {talk.asked}개의 답을 모두 읽고 셌습니다. {talk.reads[PARENTS] && <>엄마 선물을 물은 답 {talk.reads[PARENTS]}편에도 없었습니다. <From slug={PARENTS} week={week} /></>}</span>
                <details>
                  <summary>질문마다 읽은 답 보기</summary>
                  <ul>{Object.entries(talk.reads).map(([slug, n]) => (
                    <li key={slug}>{n}편 <From slug={slug} of={topic(questions.find((q) => q.slug === slug)?.text ?? slug)} week={week} /></li>
                  ))}</ul>
                </details>
              </li>
            )}
          </ul>
        </section>
        {rows.length + rest.length > 0 && (
          <section className="others">
            <h2>다른 선물도 겹칠까요?</h2>
            <p>{koreanDate(week)} 주에 AI가 맨 먼저 권한 이름입니다. 누르면 답마다 무엇을 권했는지, GenRank.com을 누르면 원래 답을 봅니다.</p>
            <ul>{rows.map((r) => <li key={r.q}><Link href={`/q/${encodeURIComponent(r.q)}`}><b>{r.ask}</b> <span>{whole(gist(r).line)} <Going /></span></Link><From slug={r.q} week={week} of={r.ask} /></li>)}</ul>
            {rest.length > 0 && (
              <details>
                <summary>개업, 집들이, 아이 선물까지 {rest.length}가지 더 보기</summary>
                <ul>{rest.map((q) => <li key={q.slug}><Link href={`/q/${encodeURIComponent(q.slug)}`}><span>{topic(q.text)} <Going /></span></Link><From slug={q.slug} week={week} of={topic(q.text)} /></li>)}</ul>
              </details>
            )}
          </section>
        )}
      </main>
      <Foot week={week} />
    </>
  );
}
