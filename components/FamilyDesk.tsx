"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { lastDate, nextDates, today } from "@/lib/dates";
import { birthCode, birthOf } from "@/lib/hongsam";
import { freshFirst, lastGift, yearWord } from "@/lib/last";
import { began, blockOf, clashing, close, given, isVisit, live, MAX_CLAIMS, merge, newId, newPlan, nextAt, pack, RECEIVERS, sameGift, takenBy, TEXT, unpack, used, whenOf, type Claim, type Plan } from "@/lib/plan";
import { adopt, currentPlan, isMine, markMine, myName, onOtherTab, planById, rivalOf, saveMyName, savedOf, savedPlans, savePlan } from "@/lib/store";
import { momSays, MOM } from "@/lib/story";
import { nextClash } from "@/lib/odds";
import { plain } from "@/lib/shape";
import { topic } from "@/lib/verdict";
import { giftPath, genrankQuestion, josa, ko, koreanDate, planTitle, withKind, type Next } from "@/lib/words";
import { ClaimForm } from "./ClaimForm";
import { DateDesk } from "./DateDesk";
import { From } from "./From";
import { Pair } from "./Pair";
import { useNames } from "./Search";
import { ShareButton } from "./ShareButton";
import { ROOM, Stage, type Box } from "./Stage";

/** 겹치지 않은 장롱이 닫히기 전에 누가 무엇을 찜했는지 읽을 틈(밀리초) */
const LOOK = 2200;
const COLORS = ["teal", "ochre", "plum", "blue", "moss"] as const;
/** 홍삼 달력에서 적은 생신을 들고 왔으면 다시 묻지 않는다. 설이나 추석에 맞춘 목록이면 그날을 그대로 둔다 */
function withBirth(plan: Plan, code: string | null): Plan {
  const [birth, when] = [birthOf(code), plan.when];
  const old = when && "month" in when ? birthCode(when) : when?.kind;
  return birth && plan.to === "엄마" && (!when || "month" in when) && old !== code ? { ...plan, when: birth, whenAt: nextAt(plan.whenAt) } : plan;
}
const inHash = (key: string) => new URLSearchParams(window.location.hash.slice(1)).get(key);

export function FamilyDesk({ top }: { top: React.ReactNode }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [me, setMe] = useState("");
  const [want, setWant] = useState("");
  const [news, setNews] = useState<string | null>(null);
  const [undo, setUndo] = useState<Claim | null>(null);
  /** 겹쳐서 내 것을 뺐고 아직 바꿀 것을 못 정했다 */
  const [dropped, setDropped] = useState(false);
  /** 열지 못한 주소: 달력의 번호가 이 휴대폰에 없거나, 주소가 잘렸다 */
  const [miss, setMiss] = useState<"id" | "code" | null>(null);
  /** 처음 보는 목록과, 이 휴대폰에 따로 있던 같은 분 목록 */
  const [pair, setPair] = useState<{ got: Plan; mine: Plan } | null>(null);
  /** 달력에서 왔는데 이 휴대폰에 남은 것이 없다 */
  const [lost, setLost] = useState(false);
  const [kept, setKept] = useState(true);
  const [others, setOthers] = useState<Plan[]>([]);
  const shown = useRef<{ plan: Plan; code: string } | null>(null);
  const toDate = useRef(false);
  const { names, topics, week } = useNames();

  const show = useCallback((got: Plan) => {
    // 그사이 다른 창에서 고친 것이 있으면 합친다
    const next = adopt(got);
    const code = pack(next);
    shown.current = { plan: next, code };
    setKept(savePlan(next));
    window.history.replaceState(null, "", `/family#p=${code}`);
    setMiss(null);
    setPair(null);
    setPlan(next);
    setOthers(savedPlans().filter((p) => p.id !== next.id && used(p)));
  }, []);

  // 주소에 담긴 판을 읽어 이 기기에 있던 같은 판과 합친다. 열지 못하면 다른 목록을 대신 열지 않고 그렇다고 알린다.
  useEffect(() => {
    const open = () => {
      // 주소가 "#p=" 바로 뒤에서 잘려도 내 목록을 그 목록인 것처럼 열지 않는다
      const [code, id] = [inHash("p"), inHash("id")];
      if (code && code === shown.current?.code) return;
      // 앞 목록에서 뺀 것을 새로 연 목록에서 되돌리게 두지 않는다
      setUndo(null);
      const got = code !== null ? unpack(code) : id ? planById(id) : currentPlan();
      if (!got) {
        setOthers(savedPlans().filter(used));
        return setMiss(code !== null ? "code" : "id");
      }
      // 식구가 따로 만든 목록이면 넣기 전에 합칠지 묻는다. 답하기 전에는 저장하지 않아 새로 고쳐도 다시 묻는다
      const rival = code !== null && inHash("want") === null && inHash("put") === null ? rivalOf(got) : null;
      if (rival) {
        shown.current = null;
        setMiss(null);
        return setPair({ got, mine: rival });
      }
      setLost(inHash("cal") !== null && !savedOf(got));
      const [mine, before, next] = [savedOf(got), currentPlan(), code ? adopt(got) : got];
      const fresh = mine ? live(next).filter((c) => !live(mine).some((o) => o.id === c.id) && !live(next).some((o) => o.id !== c.id && clashing(o.gift, c.gift))) : [];
      const put = inHash("put") ? got.claims.at(-1) : null;
      if (put) setNews(`${planTitle(next)} 목록에 ${josa(put.gift, "을", "를")} 넣었습니다.`);
      else if (fresh.length) setNews(fresh.map((c) => `${josa(c.who, "이", "가")} ${josa(c.gift, "을", "를")} 찜했습니다.`).join(" "));
      else if (code && !mine && !inHash("want") && used(before)) setNews(`새 목록을 열었습니다. 전에 적은 ${planTitle(before)} 목록은 그대로 있고, 아래에서 바꿔 열 수 있습니다.`);
      setWant((inHash("want") ?? "").slice(0, TEXT));
      show(withBirth(next, inHash("when")));
      // 생신을 적으러 왔으면 그 칸부터 보인다
      if (toDate.current) requestAnimationFrame(() => document.getElementById("when")?.scrollIntoView({ block: "start" }));
      toDate.current = false;
    };
    toDate.current = inHash("when") !== null;
    setMe(myName());
    // 화면 아래쪽에서 찜하거나 '이번엔 내가 살게요'를 누르고 왔어도 맨 위부터 보이게 한다
    if ((inHash("p") || inHash("want")) && !toDate.current) window.scrollTo({ top: 0, behavior: "instant" });
    open();
    window.addEventListener("hashchange", open);
    // 같은 목록을 두 창에 열어 두고 고쳐도 서로 지우지 않게 한다
    const off = onOtherTab(() => {
      if (!shown.current) return;
      const next = adopt(shown.current.plan);
      if (pack(next) !== shown.current.code) show(next);
    });
    return () => {
      window.removeEventListener("hashchange", open);
      off();
    };
  }, [show]);

  if (miss)
    return (
      <div className="room">
        {top}
        <div className="hero" role="alert">
          <h1>{miss === "id" ? "이 휴대폰에는 그 찜 목록이 없습니다" : "주소가 잘려서 찜 목록을 읽지 못했습니다"}</h1>
          <p className="lead">{miss === "id" ? "전에 넣은 달력에는 목록 번호만 들어 있습니다. 단톡방에 온 주소로 열면 그 목록이 나옵니다." : "보낸 사람에게 주소를 다시 받아 열어 주세요."}</p>
          <div className="acts">
            {others.slice(0, 3).map((p) => <button type="button" className="sub" key={p.id} onClick={() => show(p)}>{planTitle(p)} 목록 열기</button>)}
            <button type="button" className="link" onClick={() => show(newPlan())}>새 목록 만들기</button>
          </div>
        </div>
        <Stage boxes={[]} mood="wow" empty="비어 있습니다" alt="빈 장롱 앞에서 놀란 엄마 인형" />
      </div>
    );
  if (pair)
    return (
      <Pair
        {...pair}
        top={top}
        onJoin={() => { setNews("두 목록을 하나로 합쳤습니다. 단톡방에 다시 보내 식구들에게도 알려 주세요."); show(merge(pair.mine, pair.got)); }}
        onApart={() => { setNews(null); show(pair.got); }}
      />
    );
  if (!plan)
    return (
      <div className="room">
        {top}
        <div className="hero">
          <h1>엄마 선물, 누가 뭘 사나요?</h1>
          <p className="lead">식구마다 살 것을 찜하고 주소를 단톡방에 보내면, 같은 걸 고른 사람에게 먼저 찜한 사람을 알려 줍니다.</p>
        </div>
        <Stage boxes={[]} mood="side" alt="빈 장롱과 기다리는 엄마 인형" />
      </div>
    );

  const claims = live(plan);
  const people = [...new Set(claims.map((c) => c.who))];
  const clash = claims.filter((c) => takenBy(plan, c));
  const now = today();
  const when = whenOf(plan);
  const passed = when && lastDate(when, now);
  const done = passed && claims.some((c) => today(began(c)) <= passed) ? passed : null;
  const change = (next: Partial<Plan>) => show({ ...plan, ...next });
  function open(next: Plan) {
    setNews(null);
    setDropped(false);
    setUndo(null);
    show(next);
  }
  /** 그분 목록이 있으면 그것을, 없으면 새로 연다 */
  const openFor = (to: string) => open(others.find((p) => p.to === to) ?? newPlan(to));

  const meets = (c: Claim) => claims.some((o) => o.id !== c.id && (takenBy(plan, o)?.id === c.id || takenBy(plan, c)?.id === o.id));
  // 장롱이 모자라면 겹친 것을 먼저, 그다음 나중에 찜한 것을 넣는다
  const inside = [...claims].reverse().sort((a, b) => Number(meets(b)) - Number(meets(a))).slice(0, ROOM);
  const boxes: Box[] = claims.filter((c) => inside.includes(c)).map((c) => ({
    key: c.id,
    who: c.who,
    label: c.gift,
    shake: clash.some((x) => x.id === c.id),
    color: meets(c) ? "red" : COLORS[people.indexOf(c.who) % COLORS.length]!,
  }));

  function add(who: string, gift: string) {
    if (!plan) return;
    setMe(who);
    saveMyName(who);
    setNews(null);
    setDropped(false);
    setWant("");
    const id = newId();
    markMine(id);
    change({ claims: [...plan.claims, { id, who, gift, at: Date.now() }] });
  }
  function drop(claim: Claim) {
    if (!plan) return;
    setUndo(claim);
    change({ claims: plan.claims.map((c) => (c.id === claim.id ? { ...c, off: true, at: nextAt(c.at) } : c)) });
  }
  /** 되돌려도 처음 찜한 때는 그대로 둔다 */
  function bringBack() {
    if (!plan || !undo) return;
    change({ claims: plan.claims.map((c) => (c.id === undo.id ? { ...undo, since: began(undo), at: nextAt(c.at) } : c)) });
    setUndo(null);
  }

  const what = planTitle(plan);
  const first = clash[0];
  const holder = first && takenBy(plan, first);
  const next = nextClash(names, topics, claims.map((c) => c.gift));
  const ahead: Next | null = next && { names: next.entries.slice(0, 3).map((e) => withKind(plain(e.name), e.kinds)), count: next.count };
  const block = want ? blockOf(plan, want) : null;
  /** 내 이름으로 찜했지만 이 휴대폰에서 넣은 것은 아니다: 이름이 같은 식구이거나, 내가 다른 휴대폰에서 넣었다 */
  const namesake = block?.why === "taken" && block.by.who === me && !isMine(block.by.id);
  /** 이름은 다른데 둘 다 홍삼이라 겹친 것 */
  const red = (a?: string, b?: string) => !!a && !!b && !sameGift(a, b);
  const both = block?.why === "taken" ? red(want, block.by.gift) : block?.why === "before" ? red(want, block.past.gift) : red(first?.gift, holder?.gift);
  const past = given(plan);
  /** late: 남이 먼저 찜한 것을 내가 나중에 찜했다. 바꾸는 것이 먼저다. sent: 내가 이 휴대폰에서 찜한 것이 있으면 보내기가 먼저다 */
  const late = want ? undefined : clash.find((c) => isMine(c.id));
  const sent = claims.some((c) => isMine(c.id)) && !want && !late;
  // 아직 찜한 것이 없는 부모님 목록: 드린 선물이 있으면 새로 잰 답과 맞대고, 없으면 새로 잰 답만 알린다
  const parents = !isVisit(plan.to) && plan.to !== "아이";
  const gave = parents && !claims.length && !want ? past[0] : undefined;
  const seen = gave && names.length > 0 ? lastGift(gave.gift, yearWord(gave.year, Number(now.slice(0, 4))), names, topics, plan.to) : null;
  const fresh = parents && !claims.length && !want && !gave ? freshFirst(names, topics, plan.to) : null;
  const twin = others.find((p) => p.to === plan.to);

  return (
    <>
      <div className="room">
        {top}
        <div className="hero">
          <h1>{both && block?.why === "taken" ? `${josa(block.by.who, "이", "가")} 먼저 ${josa(block.by.gift, "을", "를")} 찜했습니다` : both && block?.why === "before" ? `${block.past.year}년에 ${josa(block.past.gift, "을", "를")} 드렸습니다` : block?.why === "taken" ? `${josa(want, "은", "는")} ${josa(block.by.who, "이", "가")} 먼저 찜했습니다` : block?.why === "before" ? `${josa(want, "은", "는")} ${block.past.year}년에 드린 선물입니다` : block?.why === "full" ? "찜 목록이 가득 찼습니다" : want ? `${josa(want, "은", "는")} ${me ? "어느 목록에 넣을까요?" : "누가 사나요?"}` : first && holder ? (holder.who === first.who ? `${both ? "홍삼을" : josa(first.gift, "을", "를")} 두 번 찜했습니다` : `${josa(holder.who, "과", "와")} ${josa(first.who, "이", "가")} ${both ? "둘 다 홍삼을" : "같은 걸"} 골랐습니다`) : claims.length ? `${what}, 여기까지 모였습니다` : seen ? seen.title : `${what}, 누가 뭘 사나요?`}</h1>
          <p className="lead" role="status">
            {block?.why === "full" ? `한 목록에는 ${MAX_CLAIMS}개까지 넣을 수 있습니다. 안 살 것을 빼고 다시 찜해 주세요.` : namesake ? "내가 넣은 것이면 그대로 두세요. 이름이 같은 다른 식구가 넣은 것이면 다른 걸로 바꿔 주세요." : block ? `${both ? `${want}도 홍삼이라 또 겹칩니다. ` : ""}다른 걸로 바꿔 적거나, 그래도 이걸로 하려면 찜하기를 누르세요.` : want ? (me ? "받는 분을 고르고 찜하기를 누르세요." : "받는 분과 이름을 고르고 찜하기를 누르세요. 식구들 화면에 그 이름으로 보입니다.") : <>
              {news && `${news} `}
              {first && holder ? `${josa(holder.gift, "은", "는")} ${josa(holder.who, "이", "가")} 먼저 찜했습니다. ${late ? "내 것을 빼고 다른 걸로 찜해 주세요." : "한 사람은 다른 걸로 바꿔 주세요."}` : news ? "" : claims.length ? `겹치는 선물이 없습니다. ${sent ? "단톡방에 보내면 식구들이 마저 채웁니다." : "내 것도 찜하고 다시 보내 주세요."}` : seen ? seen.lead : fresh ? `${fresh.lead} 내 것부터 찜하고 단톡방에 보내세요.` : "먼저 찜하는 사람이 임자입니다. 내 것부터 넣고 단톡방에 보내세요."}
              {!claims.length && !news && (seen?.q || fresh) && <> <From slug={(seen?.q || fresh?.q)!} week={week} /></>}
            </>}
          </p>
          {lost && !claims.length && <p className="say">이 휴대폰에는 식구들이 찜한 것이 남아 있지 않습니다. 단톡방에 온 주소를 열면 여기에 합쳐집니다.</p>}
          {(want || others.length > 0) && (
            <select className="which" aria-label="찜 목록" value={plan.id} onChange={(e) => { const p = others.find((o) => o.id === e.target.value); open(p ?? newPlan(e.target.value)); }}>
              {[plan, ...others].map((p) => <option key={p.id} value={p.id}>{planTitle(p)}{live(p).length > 0 && `, ${live(p).length}개 찜함`}</option>)}
              <optgroup label="새로 만들기">
                {RECEIVERS.filter((to) => to !== plan.to || used(plan)).map((to) => <option key={to} value={to}>{to} 선물</option>)}
              </optgroup>
            </select>
          )}
          <ClaimForm plan={plan} me={me} want={want} quiet={sent || !!late || dropped} onAdd={add} />
          {late && <button type="button" className="main wide" onClick={() => { drop(late); setDropped(true); setNews(`${josa(late.gift, "을", "를")} 뺐습니다. 바꿀 선물을 적고 찜하세요.`); }}>내 {late.gift} 빼고 다시 고르기</button>}
          {dropped && parents && <Link className="main wide" href="/q/products-best-general-2#alone">한 곳만 말한 선물 보기</Link>}
          {sent && <ShareButton key={plan.id} plan={plan} next={ahead} week={week} kept={kept} />}
        </div>
        <Stage
          boxes={gave && !claims.length ? [{ key: gave.id, who: yearWord(gave.year, Number(now.slice(0, 4))), label: gave.gift, color: "moss" }] : boxes}
          mood={clash.length || seen?.again ? "blank" : claims.length ? "smile" : "side"}
          says={claims.length ? momSays(claims.map((c) => c.gift)) : seen?.again ? MOM.again : undefined}
          door={{ at: !claims.length ? "open" : clash.length ? "stuck" : "shut", over: boxes.filter((b) => b.color === "red").length, load: claims.length, wait: LOOK }}
          empty="비어 있습니다"
          alt={claims.length ? `${clash.length ? "겹친 상자에 걸려 문이 안 닫히는 " : "문이 닫힌 "}장롱에 ${claims.map((c) => `${c.who} ${c.gift}`).join(", ")} 상자가 있습니다` : gave ? `장롱에 지난번에 드린 ${gave.gift} 상자가 있습니다` : "빈 장롱과 엄마 인형"}
        />
      </div>
      <main className="page">
        {done && (
          <section className="done">
            <h2>{what}, 잘 드리셨나요?</h2>
            <p>찜한 선물을 드린 선물로 옮겨 두면, 다음에 같은 걸 고를 때 알려 드립니다.</p>
            <button type="button" className="main" onClick={() => show(close(plan, done))}>드린 선물로 옮기기</button>
          </section>
        )}
        <section className="claims">
          <h2>찜한 선물{claims.length > ROOM && ` ${claims.length}개`}</h2>
          {claims.length === 0 ? (
            <p>아직 없습니다. 무엇을 살지 못 정했다면 {isVisit(plan.to) || plan.to === "아이" ? <><Link href="/door">선물마다 겹치는 정도</Link>를</> : <><Link href="/q/products-best-general-2#alone">AI 한 곳만 말한 부모님 선물</Link>을</>} 먼저 보세요.</p>
          ) : (
            <ul>
              {claims.map((c) => {
                const by = takenBy(plan, c);
                return (
                  <li key={c.id}>
                    <b>{c.who}</b>
                    <span>{c.gift}{by && <small>{by.who === c.who ? "같은 이름으로 먼저 찜한 것이 있습니다" : by.gift === c.gift ? `${josa(by.who, "이", "가")} 먼저 찜했습니다` : `${josa(by.who, "이", "가")} 먼저 찜한 ${josa(by.gift, "과", "와")} 겹칩니다`}</small>}</span>
                    <button type="button" className="link" onClick={() => drop(c)} aria-label={`${c.who} ${c.gift} 빼기`}>빼기</button>
                  </li>
                );
              })}
            </ul>
          )}
          {undo && <p className="say" role="status">{josa(undo.gift, "을", "를")} 뺐습니다. <button type="button" className="link" onClick={bringBack}>되돌리기</button></p>}
          {next && ahead && (
            <p className="next">
              {claims.length > 1 ? "찜한 것을" : josa(claims[0]!.gift, "을", "를")} 빼면 AI {ko(next.count)} 곳{next.entries.length > 1 ? "씩" : "이"} {next.entries.slice(0, 3).map((e, i) => <span key={e.slug}>{i > 0 && ", "}<Link href={giftPath(e.slug, next.topic.slug)}>{ahead.names[i]}</Link></span>)}{josa(ahead.names.at(-1)!, "을", "를").slice(ahead.names.at(-1)!.length)} 맨 앞에 둡니다. “{topic(next.topic.text)}”{josa(topic(next.topic.text), "을", "를").slice(topic(next.topic.text).length)} 물은 답에서 찜한 것과 같은 브랜드를 빼고 세었습니다. <a href={genrankQuestion(next.topic.slug)} target="_blank" rel="noreferrer">GenRank.com {koreanDate(week)} 주</a>
            </p>
          )}
          {claims.length > 0 && <p className="fine">찜했다는데 안 보이는 식구가 있으면, 그 사람이 단톡방에 보낸 주소를 열어 주세요. 여기에 합쳐집니다.</p>}
          {!sent && <ShareButton key={plan.id} plan={plan} next={ahead} week={week} kept={kept} quiet={!claims.length} />}
        </section>
        <DateDesk key={plan.id} plan={plan} onChange={(next) => change("to" in next ? { ...next, at: nextAt(plan.at) } : { ...next, whenAt: nextAt(plan.whenAt) })} onOther={openFor} />
        <section className="past">
          <h2>지난번에 드린 선물</h2>
          <p>적어 두면 새로 잰 AI 답과 맞대고, 같은 걸 다시 찜할 때 알려 드립니다.</p>
          {past.length > 0 && (
            <ul>
              {past.map((p) => (
                <li key={p.id}>
                  <b>{p.year}년</b><span>{p.gift}{p.who && <small>{p.who}</small>}</span>
                  <button type="button" className="link" aria-label={`${p.year}년 ${p.gift} 지우기`} onClick={() => change({ past: plan.past.map((x) => (x.id === p.id ? { ...x, off: true, at: nextAt(x.at) } : x)) })}>지우기</button>
                </li>
              ))}
            </ul>
          )}
          <PastForm onAdd={(year, gift) => change({ past: [...plan.past, { id: newId(), at: Date.now(), year, who: "", gift }] })} year={Number(now.slice(0, 4))} />
        </section>
        <p className="new">
          {twin && <button type="button" className="link" onClick={() => setPair({ got: plan, mine: twin })}>따로 있는 {plan.to} 선물 목록과 합치기</button>}{" "}
          <button type="button" className="link" onClick={() => open(newPlan(plan.to === "엄마" ? "아빠" : "엄마"))}>다른 분 찜 목록 새로 만들기</button>
        </p>
      </main>
    </>
  );
}

function PastForm({ year, onAdd }: { year: number; onAdd: (year: number, gift: string) => void }) {
  const [when, setWhen] = useState(year - 1);
  const [gift, setGift] = useState("");
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); if (gift.trim()) { onAdd(when, gift.trim()); setGift(""); } }}>
      <select aria-label="드린 해" value={when} onChange={(e) => setWhen(Number(e.target.value))}>
        {Array.from({ length: 6 }, (_, i) => year - i).map((y) => <option key={y} value={y}>{y}년</option>)}
      </select>
      <input aria-label="드린 선물" placeholder="정관장" value={gift} onChange={(e) => setGift(e.target.value)} maxLength={TEXT} />
      <button type="submit" className="sub" disabled={!gift.trim()}>적어 두기</button>
    </form>
  );
}
