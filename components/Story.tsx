"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { keepPast, pastOf, place, put } from "@/lib/claim";
import { alike } from "@/lib/find";
import { boxesLine, isRed, usualLine } from "@/lib/hongsam";
import { lastGift } from "@/lib/last";
import { pack, sameGift, type Plan } from "@/lib/plan";
import { copy, noteOf, send, SENT_SAY, type Sent } from "@/lib/send";
import { saveMyName, savePlan } from "@/lib/store";
import { ahead, COUNT, deal, gist, MOM, nextRound, opening, piled, sizes, tell, WHO, type Hand, type Round } from "@/lib/story";
import { shortLabel } from "@/lib/verdict";
import { josa, koreanDate, names as list, wantPath, whole } from "@/lib/words";
import { From } from "./From";
import { LastYear } from "./LastYear";
import { Note } from "./Note";
import { useNames } from "./Search";
import { Stage, type Box } from "./Stage";

/** ask: 몇 남매인지 고르기 전, going: 물어보고 오는 중, home: 장롱에 다 넣음, who: 찜할 사람 고르기, mine: 찜함 */
type Step = "ask" | "going" | "home" | "who" | "mine";
/** 겹치지 않은 상자의 색. 둘째부터는 옷 색과 같아 누구 것인지 보인다. 빨강은 겹친 것에만 쓴다 */
const OWN = ["plum", "ochre", "teal", "blue"] as const;
/** 엄마 선물을 바로 넣어도 되는 목록 */
const MOMS = ["엄마", "부모님"];

/** 단톡방에 아직 닿지 않았을 때 하는 말. 이 화면의 주소에는 목록이 없으므로 찜 목록을 열게 한다 */
const NOT_YET: Partial<Record<Sent, string>> = { stopped: "찜은 해 두었습니다. 아래 글은 아직 단톡방에 보내지 않았습니다.", failed: "찜은 해 두었지만 보낼 글을 복사하지 못했습니다. 찜 목록을 열고 주소창의 주소를 길게 눌러 보내 주세요." };

type Props = { rounds: Round[]; week: string; title: string; top: React.ReactNode; /** 정관장이 첫 추천인 주에만: 이번 주 답에 나온 한 상자의 포 수와 오늘 */ year?: { pack: number; now: string }; onCount?: (kids: number) => void };
type Mine = { plan: Plan; hand: Hand; kept: boolean; sent: Sent | null };

/** 첫 화면: AI마다 맨 먼저 권한 상자가 엄마 장롱에 쌓여 있다. 몇 남매인지 누르면 저마다 다른 AI에게 물어본 실제 첫 추천을 들고 와 엄마 장롱에 넣는다. 겹치면 그 자리에서 먼저 찜하고 단톡방에 알린다. */
export function Story({ rounds, week, title, top, year, onCount }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("ask");
  const [at, setAt] = useState(0);
  const [hands, setHands] = useState<Hand[]>([]);
  const [landed, setLanded] = useState(0);
  const [mine, setMine] = useState<Mine | null>(null);
  /** 작년에 드린 선물. kept: 드린 선물에 적어 두었는지 */
  const [last, setLast] = useState<{ gift: string; kept: boolean } | null>(null);
  const [heading, room] = [useRef<HTMLHeadingElement>(null), useRef<HTMLDivElement>(null)];
  const { names, topics } = useNames();
  const round = rounds[at];
  const n = hands.length;

  function go(count: number, next: number) {
    onCount?.(count);
    setAt(next);
    setHands(deal(rounds[next]!, count));
    setLanded(0);
    setMine(null);
    setLast(null);
    setStep("going");
    // 단추를 찾느라 내려온 화면을 올려, 남매가 들고 오는 것부터 보이게 한다
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
  }
  /** 다 넣었다. 작년에 드린 것을 전에 적어 두었으면 바로 맞댄다 */
  function arrive(count: number) {
    setLanded(count);
    const past = pastOf(new Date().getFullYear() - 1, "부모님", MOMS)?.past;
    if (past) setLast({ gift: past.gift, kept: true });
    setStep("home");
  }

  // 고르기 전에는 엄마가 웃지 않을 수 있어, 누르자마자 바뀔 얼굴을 미리 받아 둔다
  useEffect(() => void (new Image().src = "/clay/mom-smile.webp"), []);

  // 손에 든 상자를 장롱의 제자리로 하나씩 옮긴다. 움직임을 줄이는 설정이면 바로 다 넣는다.
  useEffect(() => {
    if (step !== "going") return;
    heading.current?.focus({ preventScroll: true });
    for (let i = 1; i <= hands.length; i++) new Image().src = `/kids/${i}-wow.webp`;
    const box = room.current;
    const held = [...(box?.querySelectorAll<HTMLElement>(".hold") ?? [])];
    const slots = [...(box?.querySelectorAll<HTMLElement>(".inside .box") ?? [])];
    if (!held[0]?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return arrive(hands.length);
    let on = true;
    const timers = held.map((h, i) =>
      setTimeout(() => {
        const [a, b] = [h.getBoundingClientRect(), slots[i]!.getBoundingClientRect()];
        const [x, y, k] = [b.left + b.width / 2 - (a.left + a.width / 2), b.top + b.height / 2 - (a.top + a.height / 2), b.width / a.width];
        h.animate([{ transform: "none" }, { transform: `translate(${x * 0.45}px, ${y - a.height * 1.6}px) scale(${(1 + k) / 2}) rotate(-4deg)`, offset: 0.62 }, { transform: `translate(${x}px, ${y}px) scale(${k})` }], { duration: 560, easing: "cubic-bezier(.4, 0, .5, 1)", fill: "forwards" }).onfinish = () => {
          if (!on) return;
          setLanded(i + 1);
          if (i === held.length - 1) setTimeout(() => on && arrive(held.length), 320);
        };
      }, 620 + held.length * 90 + i * 380),
    );
    // 느린 휴대폰에서 움직임이 끝나지 않아도 '묻고 오는 중'에 멈춰 있지 않게, 두 배쯤 기다린 뒤에는 바로 다 넣는다
    timers.push(setTimeout(() => on && arrive(held.length), 3200 + held.length * 470));
    return () => {
      on = false;
      timers.forEach(clearTimeout);
    };
  }, [step, hands]);

  // 단추가 바뀌면 읽던 자리를 잃지 않게 제목으로 옮긴다
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    if (step !== "going") heading.current?.focus({ preventScroll: true });
  }, [step, last?.gift]);

  /** 작년 선물을 고르면 드린 선물로 적고 맞댄다. null이면 잘못 고른 것을 지우고 다시 묻는다 */
  function remember(gift: string | null) {
    const year = new Date().getFullYear() - 1;
    const spot = pastOf(year, "부모님", MOMS);
    if (spot && (gift || last?.kept)) keepPast(spot.plan, year, gift, spot.past);
    setLast(gift ? { gift, kept: !!spot } : null);
  }

  async function claim(hand: Hand) {
    const { plan, ask } = place(hand.gift, "부모님", MOMS, !!last);
    if (ask) return router.push(`/family#p=${pack(plan)}&want=${encodeURIComponent(hand.gift)}`);
    const next = put(plan, hand.who, hand.gift);
    const kept = savePlan(next);
    saveMyName(hand.who);
    const now = { plan: next, hand, kept, sent: null };
    setMine(now);
    setStep("mine");
    await tellRoom(now);
  }
  const nextOf = (hand: Hand) => round?.next[hand.slug] ?? null;
  async function tellRoom(now: Mine, how = send) {
    setMine({ ...now, sent: await how(now.plan, nextOf(now.hand), week) });
  }

  const tale = round && n ? tell(hands, round) : null;
  const chips = [...new Set([...rounds.slice(0, 2).flatMap((r) => gist(r).label ?? []), "안마기"])];
  // 작년 선물이 이번에 들고 온 것 가운데 있는지. 갤럭시를 드렸으면 갤럭시 A17도 같은 것으로 본다
  const near = useMemo(() => (last ? new Set([...alike(names, last.gift)].map((i) => names[i]!.slug)) : null), [names, last]);
  const again = last ? hands.find((h) => sameGift(h.gift, last.gift) || near?.has(h.slug)) : undefined;
  const seen = last && names.length > 0 ? lastGift(last.gift, "작년", names, topics) : null;
  const repeat = !!again && !!seen?.again;

  // 고를 수 있는 남매 수가 없는 주에는 장롱을 비워 둔다
  const pile = step === "ask" && rounds[0] && sizes(rounds).length ? piled(rounds[0]) : null;
  const boxes: Box[] = pile
    ? pile.boxes.map((b, i): Box => ({ key: b.ai, label: b.label, color: b.same ? "red" : OWN[i % OWN.length] }))
    : step === "mine" && mine
      ? [{ key: "mine", who: mine.hand.who, label: mine.hand.gift, color: "teal" }]
      : [
          ...(last && step !== "going" ? [{ key: "last", who: "작년", label: last.gift, color: again ? "red" : "moss", how: "put" } as Box] : []),
          ...hands.map((h, i): Box => ({ key: h.who, who: h.who, label: tale?.brand && tale.same.includes(h.who) ? tale.brand : h.gift, color: tale?.same.includes(h.who) || h === again || (again && sameGift(h.gift, again.gift)) ? "red" : OWN[i]!, how: i < landed ? "put" : "away" })),
        ];
  const face = (i: number) => (step === "going" ? "smile" : step === "mine" ? (hands[i]!.who === mine?.hand.who ? "smile" : "side") : tale?.same.includes(hands[i]!.who) ? "wow" : "smile");
  const more = round ? nextRound(rounds, at, n) : at;
  const after = mine && nextOf(mine.hand);
  const told = mine?.sent === "sent" || mine?.sent === "copied";
  const says = pile ? pile.says : step === "home" || step === "who" ? (repeat ? MOM.again : tale?.says) : step === "mine" && told ? MOM.mine : undefined;
  const gifts = [...new Set(hands.map((h) => h.gift))];
  const reds = year ? hands.filter((h) => isRed(h.gift)).length : 0;
  const top1 = rounds[0] ? ahead(rounds[0]) : null;

  return (
    <div className="room home" ref={room} data-step={step}>
      {top}
      <div className="hero">
        <h1 ref={heading} tabIndex={-1}>
          {step === "ask" ? title : step === "going" ? `${josa(COUNT[n]!, "이", "가")} 저마다 묻고 옵니다` : step === "mine" && mine ? `${josa(mine.hand.who, "이", "가")} ${josa(mine.hand.gift, "을", "를")} 찜했습니다` : step === "who" ? "나는 몇째인가요?" : (seen?.title ?? tale?.title)}
        </h1>
        {step === "ask" && (
          <>
            <p className="lead">{rounds[0] && top1 ? <>{top1} <From slug={rounds[0].q} week={week} /></> : rounds[0] ? <>{opening(rounds[0])} <From slug={rounds[0].q} week={week} /></> : "형도 누나도 AI에게 물었다면 같은 이름을 먼저 들었을 수 있습니다."}</p>
            {sizes(rounds).length === 0 ? (
              <div className="ask">
                <p>엄마 선물을 물은 이 주의 답을 아직 받지 못했습니다. <small>찜하고 단톡방에 알리는 일은 지금도 할 수 있습니다.</small></p>
                <Link className="main" href="/family">엄마 선물 찜하기</Link>
              </div>
            ) : (
              <div className="ask" role="group" aria-labelledby="how-many">
                <p id="how-many">우리 집은 몇 남매인가요? <small>누르면 AI가 권한 첫 선물을 하나씩 들고 옵니다.</small></p>
                <div className="picks">
                  {sizes(rounds).map((c) => (
                    <button type="button" key={c} onClick={() => go(c, 0)}>
                      <span className="faces" aria-hidden="true" style={{ "--n": c } as React.CSSProperties}>{WHO[c]!.map((w, i) => <img key={w} src={`/kids/${i + 1}-smile.webp`} width={240} height={i % 2 ? 417 : 441} alt="" />)}</span>
                      <b>{COUNT[c]}</b>
                    </button>
                  ))}
                </div>
                {top1 && year && <p className="fine">{usualLine(year.pack)} <a href="#year">달력으로 보기</a></p>}
              </div>
            )}
          </>
        )}
        {(step === "going" || step === "home") && tale && round && (
          <div className="told" data-wait={step === "going" || undefined}>
            {step === "home" && year && reds > 1 && <p className="cups">{whole(boxesLine(reds, year.now, year.pack))} <a href="#year">1년이면 며칠인지 보기</a></p>}
            <p className="lead">{step === "going" ? <>{koreanDate(week)} 주에 저마다 다른 AI에게 “{round.text}”라고 물은 답입니다.</> : (seen?.lead ?? tale.lead)} <From slug={(step === "home" && seen?.q) || round.q} week={week} /></p>
            {step === "going" ? (
              <button type="button" className="main" disabled>{josa(COUNT[n]!, "이", "가")} 묻고 오는 중</button>
            ) : repeat ? (
              <Link className="main" href={`/q/${encodeURIComponent(round.q)}#alone`}>한 곳만 말한 선물 보기</Link>
            ) : (
              <button type="button" className="main" onClick={() => setStep("who")}>내가 먼저 찜하고 단톡방에 알리기</button>
            )}
            {repeat && again && <button type="button" className="link" onClick={() => setStep("who")}>그래도 {again.gift} 찜하기</button>}
            <LastYear key={at + hands.map((h) => h.ai).join()} gift={last?.gift ?? null} chips={chips} kept={!!last?.kept} onPick={remember} />
            <div className="on-floor">
              <details className="heard">
                <summary>{josa(COUNT[n]!, "이", "가")} AI에게 들은 말</summary>
                <ul>
                  {hands.map((h) => <li key={h.who}><b>{h.who}</b> <span>{h.ai}에게 물어 {josa(h.gift, "을", "를")} 맨 먼저 들었습니다.{h.why && <q>{h.why}</q>}</span></li>)}
                </ul>
                <p className="fine">“{round.text}”라고 물었을 때 AI가 실제로 한 답입니다. 누가 어느 AI에게 물었는지는 누를 때마다 섞습니다. <From slug={round.q} week={week} /></p>
              </details>
              <p className="links">
                {more !== at && <button type="button" className="link" onClick={() => go(n, more)}>이번엔 {josa(rounds[more]!.ask, "을", "를")} 물어보기</button>}
                <button type="button" className="link" onClick={() => setStep("ask")}>남매 수 다시 고르기</button>
              </p>
            </div>
          </div>
        )}
        {step === "who" && (
          <div className="told">
            <p className="lead">누르면 들고 온 선물을 찜하고, 단톡방에 보낼 글을 띄웁니다. 단톡방에 식구가 먼저 보낸 주소가 있으면 그 주소에서 찜하세요.</p>
            <div className="picks one" role="group" aria-label="나는 몇째">
              {hands.map((h, i) => (
                <button type="button" key={h.who} onClick={() => claim(h)} aria-label={`${h.who}, ${h.gift} 찜하기`}>
                  <span className="faces" aria-hidden="true" style={{ "--n": 1 } as React.CSSProperties}><img src={`/kids/${i + 1}-smile.webp`} width={240} height={i % 2 ? 417 : 441} alt="" /></span>
                  <b>{h.who}</b>
                </button>
              ))}
            </div>
            <p className="links on-floor">
              {gifts.length === 1 ? <Link href={wantPath(gifts[0]!)}>며느리, 사위처럼 다른 이름으로 찜하기</Link> : <><span className="line">며느리, 사위라면 이 가운데 무엇인가요?</span>{gifts.map((g) => <Link key={g} href={wantPath(g)} aria-label={`며느리나 사위 이름으로 ${g} 찜하기`}>{g}</Link>)}</>}
              <button type="button" className="link" onClick={() => setStep(mine ? "mine" : "home")}>돌아가기</button>
            </p>
          </div>
        )}
        {step === "mine" && mine && (
          <div className="told">
            <p className="lead" role="status">{mine.sent ? NOT_YET[mine.sent] ?? SENT_SAY[mine.sent] : "단톡방에 보낼 글을 띄웁니다."}</p>
            <Note text={noteOf(mine.plan, after, week)} />
            {!mine.kept && <p className="say bad" role="alert">이 브라우저는 창을 닫으면 목록을 잊습니다. 닫기 전에 단톡방에 보내 두세요.</p>}
            {mine.sent === "stopped" ? <button type="button" className="main" onClick={() => tellRoom(mine)}>단톡방에 보내기</button> : <Link className="main" href={`/family#p=${pack(mine.plan)}`}>찜 목록 열기</Link>}
            <div className="on-floor">
              <p className="links">
                <button type="button" className="link" onClick={() => tellRoom(mine, copy)}>{mine.sent === "copied" ? "다시 복사" : "글 복사하기"}</button>
                {mine.sent === "stopped" && <Link href={`/family#p=${pack(mine.plan)}`}>찜 목록 열기</Link>}
                <button type="button" className="link" onClick={() => setStep("who")}>내가 {josa(mine.hand.who, "이", "가")} 아니에요</button>
              </p>
              {after && round && <p className="fine">{josa(list(after.names), "은", "는")} {josa(mine.hand.gift, "을", "를")} 뺀 AI 답에서 맨 앞에 온 이름입니다. <From slug={round.q} week={week} /></p>}
            </div>
          </div>
        )}
      </div>
      <Stage
        boxes={step === "ask" && !pile ? [] : boxes}
        mood={pile ? pile.mood : step === "ask" || step === "going" || step === "mine" ? "smile" : repeat ? "blank" : tale!.mood}
        says={says}
        alt={pile ? `엄마 장롱에 ${pile.boxes.map((b) => `${josa(b.ai, "이", "가")} 맨 먼저 권한 ${b.label}`).join(", ")} 상자가 쌓여 있습니다` : step === "ask" ? "비어 있는 엄마 장롱 옆에서 엄마 인형이 웃으며 기다립니다" : `${hands.map((h) => `${josa(h.who, "은", "는")} ${h.ai}에게 물어 ${josa(h.gift, "을", "를")}`).join(", ")} 들고 왔습니다${step === "mine" ? `. 장롱에는 ${mine?.hand.who} ${mine?.hand.gift} 상자만 있습니다` : last ? `. 장롱 맨 아래에는 작년에 드린 ${last.gift} 상자가 있습니다` : ""}`}
      >
        {step !== "ask" && (
          <div className="kids" style={{ "--n": n } as React.CSSProperties} key={hands.map((h) => h.ai).join()}>
            {hands.map((h, i) => (
              <div className="kid" key={h.who} style={{ "--i": i } as React.CSSProperties}>
                <div className="bust"><img src={`/kids/${i + 1}-${face(i)}.webp`} width={240} height={i % 2 ? 417 : 441} alt="" /></div>
                {step === "going" && (
                  <div className="hold" data-gone={i < landed || undefined}>
                    <img src={`/clay/box-${boxes[i]!.color}.webp`} width={480} height={153} alt="" />
                    <span><i>{h.gift}</i></span>
                  </div>
                )}
                <p><b>{h.who}</b><small>{shortLabel(h.ai)}</small></p>
              </div>
            ))}
          </div>
        )}
      </Stage>
    </div>
  );
}
