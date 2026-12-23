"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { daysBetween, lastDay } from "@/lib/dates";
import { dosesOf, MAKER_PACK, packLine, packsSaid } from "@/lib/dose";
import { birthCode, buyPath, calendarPath, codeOf, datesOf, DAY_NAME, giftLine, giftsOf, GUESS, LABEL, momOnYear, monthsOf, ORDER, packChoices, restLine, soonerLine, whoEats, whoLine, yearLine, yearNote, yearOf, type Cell, type Day, type Month, type Red, type Setup, type Year } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { copyText, sendText, SENT_SAY, type Sent } from "@/lib/send";
import { COUNT } from "@/lib/story";
import { josa, ko, koreanDate, whole } from "@/lib/words";
import { From } from "./From";
import { Note } from "./Note";

type Props = { setup: Setup; onChange: (next: Partial<Setup>) => void; now: string; /** AI 답을 받지 못했거나 정관장이 첫 추천이 아닌 주에는 없다 */ red: Red | null; week?: string; /** 이 화면의 제목이면 h1 */ alone?: boolean };

/** 상자 하나에 색 하나. 저마다 사면 모두 빨강, 한 사람만 사면 홍삼 하나만 초록이고 나머지는 다른 색이다 */
const COLORS = ["teal", "plum", "ochre", "blue"] as const;

/** 엄마 방 벽에 걸린 홍삼 달력. 다음에 드리는 날부터 1년, 하루가 한 칸이고 홍삼을 드시는 날이 찬다. 초록 상자를 누르면 한 사람만 샀을 때의 1년으로 바뀐다. */
export function YearRoom({ setup, onChange, now, red, week, alone }: Props) {
  const year = useMemo(() => yearOf(setup, now), [setup, now]);
  const months = useMemo(() => (year ? monthsOf(year) : []), [year]);
  const dates = useMemo(() => new Map(datesOf({ ...setup, days: ORDER }, now).map((d) => [d.day, d.date])), [setup, now]);
  /** fill: 첫날부터 채우는 중, wave: 받은 달력이 한 번 물결침, turn: 저마다와 한 사람만 사이를 오가는 중 */
  const [play, setPlay] = useState<"fill" | "wave" | "turn" | null>(alone ? "wave" : null);
  const [changed, setChanged] = useState(false);
  /** 다 찬 달력을 본 뒤에 초록 상자가 한 번 들썩인다 */
  const [ready, setReady] = useState(!!alone);
  const grid = useRef<HTMLDivElement>(null);
  const one = !!setup.one;
  const mom = momOnYear(year, one);
  const Title = alone ? "h1" : "h2";

  // 화면을 내려 달력이 처음 보이는 순간 한 번만 첫날부터 채운다. 그 전에는 다 찬 달력으로 두어, 움직임이 없는 곳에서도 결과가 보인다
  useEffect(() => {
    // 누르면 바로 바뀌게, 바뀐 뒤의 상자와 엄마 얼굴을 미리 받아 둔다
    const early = () => ["box-red", "box-teal", "mom-smile", "mom-blank"].forEach((name) => void (new Image().src = `/clay/${name}.webp`));
    if (alone || typeof IntersectionObserver === "undefined") return early();
    let eye: IntersectionObserver | undefined;
    const watch = () => {
      early();
      eye = new IntersectionObserver(([e]) => {
        if (!e?.isIntersecting) return;
        setPlay("fill");
        eye?.disconnect();
      });
      if (grid.current) eye.observe(grid.current);
    };
    window.addEventListener("scroll", watch, { once: true, passive: true });
    return () => {
      window.removeEventListener("scroll", watch);
      eye?.disconnect();
    };
  }, [alone]);
  // 느린 휴대폰에서 움직임이 밀려도 세던 수에 머물지 않고 결과를 바로 보인다
  useEffect(() => {
    if (play !== "fill" && play !== "turn") return;
    const done = setTimeout(rest, play === "fill" ? 2400 : 1700);
    return () => clearTimeout(done);
  }, [play, one]);
  function rest() {
    setPlay(null);
    setReady(true);
  }

  function pick(next: Partial<Setup>) {
    setPlay(null);
    setChanged(true);
    onChange(next);
  }
  function turn() {
    setPlay("turn");
    setChanged(true);
    onChange({ one: !one });
  }
  const flip = (day: Day) => pick({ days: ORDER.filter((d) => (d === day ? !setup.days.includes(d) : setup.days.includes(d))) });

  return (
    <section className="year" id="year" data-one={one || undefined} data-play={play ?? undefined}>
      {/* 달이 열셋이면 마지막 달 옆의 빈자리에 엄마가 앉고, 열둘로 꽉 차거나 하나도 없으면 자리를 따로 낸다 */}
      <div className="hung" data-room={months.length % 12 === 0 || undefined}>
        <Nail />
        <img className="rail" src="/clay/rail.webp" width={720} height={98} alt="" />
        <div className="sheet">
          <Title className="big">
            <span className="sr">{year ? `${whoLine(setup, year.times)} ${josa(whoEats(setup.eaters), "은", "는")} ${yearLine(year)}` : "드리는 날을 켜면 1년에 며칠인지 셉니다"}</span>
            <span aria-hidden="true">
              <span>{year ? whoLine(setup, year.times) : "드리는 날을 켜 보세요"}</span>
              {/* 수는 글자로 적고, 세는 동안만 글자를 감추고 CSS가 센다 */}
              <b>1년에 <i style={{ "--count": year?.on ?? 0 } as React.CSSProperties} onAnimationEnd={rest} onTransitionEnd={rest}><span>{year?.on ?? 0}</span></i>일</b>
              <span>{year ? restLine(year) : "아무 날도 켜지 않았습니다"}</span>
            </span>
          </Title>
          <p className="sr" role="status">{changed && year ? `${yearLine(year)}. ${giftLine(setup, year.times)}` : ""}</p>
          {year && (
            <button type="button" className="swap" data-ready={(ready && !changed) || undefined} data-box={one ? "red" : "teal"} onClick={turn}>{one ? `${josa(COUNT[setup.kids]!, "이", "가")} 저마다 사면?` : "한 사람만 사면?"}</button>
          )}
          <div className="days" role="group" aria-label="홍삼을 드리는 날">
            {ORDER.map((d) => (
              <div key={d}>
                <button type="button" aria-pressed={setup.days.includes(d)} disabled={!dates.get(d)} onClick={() => flip(d)}>
                  <b>{DAY_NAME[d]}</b> <small>{dates.get(d) ? koreanDate(dates.get(d)!).replace("월 ", ".").replace("일", "") : "모름"}</small>
                </button>
                <span aria-hidden="true">{setup.days.includes(d) && COLORS.slice(0, setup.kids).map((c, i) => <i key={c} data-box={one ? c : "red"} style={{ "--i": i } as React.CSSProperties} />)}</span>
              </div>
            ))}
          </div>
          {year && <p className="gifts">{giftLine(setup, year.times)}</p>}
          <div className="months" ref={grid}>
            {months.map((m, i) => <MonthOf key={m.key} month={m} start={year!.start} last={i > 0 && m.year !== months[0]!.year && (i === months.length - 1 || months[i - 1]!.year !== m.year)} />)}
          </div>
          {year && <ul className="sr">{months.map((m) => <li key={m.key}>{m.year}년 {m.label} {m.on}일{m.gifts.length > 0 && `, ${m.gifts.map((g) => DAY_NAME[g]).join(", ")}`}</li>)}</ul>}
        </div>
        <div className="by">
          <b className="bubble" key={mom.says}>{mom.says}</b>
          <img src={`/clay/mom-${mom.mood}.webp`} width={400} height={563} loading="lazy" alt={`달력 앞에 앉은 엄마 인형이 “${mom.says}”라고 말합니다`} />
        </div>
      </div>

      <div className="on-floor">
        <Acts setup={setup} year={year} now={now} red={red} buy={one || !!alone} />
        {setup.days.includes("birth") && <BirthRow setup={setup} onChange={pick} />}
        <details className="fit">
          <summary>우리 집에 맞춰 세기 <small>{COUNT[setup.kids]}, {setup.pack}포, {setup.eaters > 1 ? "두 분" : "혼자"}</small></summary>
          <div className="set">
            <Row label="남매" list={[2, 3, 4]} now={setup.kids} name={(n) => COUNT[n]!} onPick={(kids) => pick({ kids })} />
            <Row label="한 상자" list={packChoices(red?.dose, setup.pack)} now={setup.pack} name={(n) => `${n}포`} onPick={(pack) => pick({ pack })} />
            <Row label="드시는 분" list={[1, 2]} now={setup.eaters} name={(n) => (n === 1 ? "혼자" : "두 분")} onPick={(eaters) => pick({ eaters })} />
          </div>
        </details>
        <Basis setup={setup} red={red} week={week} />
        {!one && year?.sooner && <p>{whole(soonerLine(year)!)}</p>}
        <Why setup={setup} year={year} red={red} week={week} />
      </div>
    </section>
  );
}

const Nail = () => (
  <svg className="nail" viewBox="0 0 200 40" aria-hidden="true">
    <path d="M24 40 100 9l76 31" fill="none" stroke="#5c4438" strokeWidth="2.5" />
    <circle cx="100" cy="8" r="6.5" fill="#8a5a26" />
    <circle cx="98" cy="6" r="2.2" fill="#e8b04a" />
  </svg>
);

/** last: 해가 바뀐 첫 달과 맨 끝 달에는 해를 함께 적는다 */
function MonthOf({ month, start, last }: { month: Month; start: string; last: boolean }) {
  return (
    <div className="month" aria-hidden="true">
      <p><b>{month.label}</b> {month.gifts.length ? <small>{month.gifts.map((g) => DAY_NAME[g]).join(" ")}</small> : last && <span>{month.year}</span>}</p>
      <div>{month.cells.map((c, i) => <Box key={c.date} cell={c} at={daysBetween(start, c.date)} from={i === 0 ? month.first + 1 : undefined} />)}</div>
    </div>
  );
}
/** at은 첫날부터 며칠째인지. 칸이 바뀌는 차례다 */
function Box({ cell, at, from }: { cell: Cell; at: number; from?: number }) {
  const style = { ...(from && { gridColumnStart: from }), ...(cell.in && { "--d": at }) } as React.CSSProperties;
  return <i data-on={!cell.in ? "no" : cell.gifts.length ? "gift" : cell.on ? "red" : undefined} style={from || cell.in ? style : undefined} />;
}

/** 벽에 걸린 작은 달력. 누르면 큰 달력으로 간다 */
export function MiniYear({ year }: { year: Year }) {
  return (
    <a className="mini-year" href="#year" aria-label={`엄마의 홍삼 달력 보기. ${yearLine(year)}`}>
      <Nail />
      <span>
        <small>1년에</small>
        <b>{year.on}일</b>
        <span aria-hidden="true">{monthsOf(year).slice(0, 12).map((m) => <i key={m.key} style={{ "--full": m.on / m.cells.length } as React.CSSProperties} />)}</span>
      </span>
    </a>
  );
}

function Row({ label, list, now, name, onPick }: { label: string; list: number[]; now: number; name: (n: number) => string; onPick: (n: number) => void }) {
  return (
    <div className="line" role="group" aria-label={label}>
      <span>{label}</span>
      {list.map((n) => <button type="button" key={n} aria-pressed={n === now} onClick={() => onPick(n)}>{name(n)}</button>)}
    </div>
  );
}

/** 생신은 여기 한 곳에서만 적는다. 적은 생신을 들고 가면 5년치 알림을 휴대폰 달력에 넣을 수 있다 */
function BirthRow({ setup, onChange }: { setup: Setup; onChange: Props["onChange"] }) {
  const b = setup.birth ?? GUESS;
  const set = (kind: "lunar" | "solar", month: number, day: number) => onChange({ birth: { kind, month, day: Math.min(day, lastDay(kind, month)) } });
  return (
    <div className="birth">
      <div className="line" role="group" aria-label="엄마 생신">
        <span>생신</span>
        <select aria-label="음력인지 양력인지" value={b.kind} onChange={(e) => set(e.target.value as "lunar" | "solar", b.month, b.day)}>
          <option value="lunar">음력</option>
          <option value="solar">양력</option>
        </select>
        <select aria-label="생신 달" value={b.month} onChange={(e) => set(b.kind, Number(e.target.value), b.day)}>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
        </select>
        <select aria-label="생신 날" value={b.day} onChange={(e) => set(b.kind, b.month, Number(e.target.value))}>
          {Array.from({ length: lastDay(b.kind, b.month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}
        </select>
      </div>
      {setup.birth ? <Link className="link" href={`/family#when=${birthCode(setup.birth)}`}>생신 2주 전에 휴대폰 달력으로 알림 받기</Link> : <p className="fine">보기 날짜입니다. 고르시면 2주 전 알림도 받습니다.</p>}
    </div>
  );
}

/** 이 달력을 보고 할 일. buy: 한 사람만 사는 달력이거나 받은 달력이면 '이번엔 내가 살게요'가 먼저고 보내기는 다음이다 */
function Acts({ setup, year, now, red, buy }: { setup: Setup; year: Year | null; now: string; red: Red | null; buy: boolean }) {
  const [done, setDone] = useState<{ sent: Sent; code: string; text: string } | null>(null);
  if (!year) return null;
  const tell = async (how: typeof sendText) => {
    const text = yearNote(setup, year, setup.one ? yearOf({ ...setup, one: false }, now) : null);
    setDone({ sent: await how(text, `${window.location.origin}${calendarPath(setup)}`), code: codeOf(setup), text });
  };
  return (
    <div className="todo">
      {buy && <Link className="main" href={buyPath(red)}>이번엔 내가 살게요</Link>}
      <button type="button" className={buy ? "sub" : "main"} onClick={() => tell(sendText)}>이 달력, 단톡방에 보내기</button>
      <p role="status" className="sent">{done && (done.sent === "sent" ? "보냈습니다. 열면 같은 달력이 보입니다." : done.sent === "failed" ? "복사하지 못했습니다. 아래 글을 길게 눌러 복사해 주세요." : SENT_SAY[done.sent])}</p>
      {done && done.sent !== "sent" && (
        <>
          <Note text={done.text} path={`/calendar/${done.code}`} />
          <button type="button" className="link" onClick={() => tell(copyText)}>{done.sent === "copied" ? "다시 복사" : "글 복사하기"}</button>
        </>
      )}
    </div>
  );
}

/** 왜 세었고 상자의 크기는 어디서 왔는지. 둘 다 이번 주 답에서 읽은 것이다 */
function Basis({ setup, red, week }: Pick<Props, "setup" | "red" | "week">) {
  if (!red) return <p className="lead">정관장을 한 상자씩 사 드리면 며칠이나 드시는지, 하루 한 포씩 세었습니다.</p>;
  const { dose } = red;
  const [days, unsure] = [dosesOf(dose, "days"), dosesOf(dose, "unsure")];
  return (
    <p className="lead">
      {days > 0 ? `${asked(dose.read)} 가운데 한 상자가 며칠 치인지 적은 답은 ${days}편입니다. ` : unsure === 0 && `${asked(dose.read)}${dose.answers < dose.read ? ` 가운데 ${dose.answers}편이` : "이 모두"} 정관장이나 홍삼을 말했지만, 한 상자가 며칠 치인지 적은 답은 없었습니다. `}
      {packLine(dose, setup.pack).replace(/포\(/g, "포\u2060(").replace(")입니다", ")\u2060입니다").replace("한 포씩", "한\u00a0포씩")} {week && <From slug={dose.packs[0]?.slug ?? PARENTS} week={week} />}
    </p>
  );
}
const asked = (read: number) => `부모님 선물과 건강 선물을 물은 답 ${read}편`;

/** 하루 한 포와 한 상자 포 수를 어디서 가져왔는지, 며칠 치인지 적은 답을 어떻게 셌는지 */
function Why({ setup, year, red, week }: Pick<Props, "setup" | "red" | "week"> & { year: Year | null }) {
  const { lines = [], packs = [] } = red?.dose ?? {};
  const [days, unsure] = red ? [dosesOf(red.dose, "days"), dosesOf(red.dose, "unsure")] : [0, 0];
  const from = packs.some((p) => p.count === setup.pack);
  const gifts = year && giftsOf({ ...setup, one: true }, year.times);
  const said = (s: { text: string; ai: string; slug: string }) => (
    <li key={s.slug + s.ai + s.text}><q>{s.text}</q> <small>{s.ai}</small> {week && <From slug={s.slug} week={week} />}</li>
  );
  return (
    <div className="why">
      <p className="fine">셈한 날이고, 실제로 드신 날은 아닙니다. 드시는 약이 있으면 먼저 확인하세요.</p>
      <details>
        <summary>어떻게 셌는지 보기</summary>
        <p><b>하루 한 포.</b> 제조사 직영 정관장몰의 {LABEL.name} 상품에 “{LABEL.how}”라고 적혀 있습니다. <a href={LABEL.url} target="_blank" rel="noreferrer">정관장몰, {koreanDate(LABEL.seen)} 확인</a></p>
        <p><b>한 상자 {setup.pack}포.</b> {from ? `이번 주 AI 답에 나온 상자입니다.${setup.pack === MAKER_PACK ? " 정관장몰 상품에 적힌 수와도 같습니다." : ""}` : setup.pack === MAKER_PACK ? "정관장몰 상품에 적힌 수입니다." : "고르신 수로 셌습니다."}{packsSaid(red?.dose).length > 0 && " 상자의 크기를 적은 문장은 이것입니다."}</p>
        {packs.length > 0 && <ul>{packs.map(said)}</ul>}
        {gifts && <p><b>한 사람만 사면.</b> {josa(COUNT[setup.kids]!, "이", "가")} {ko(year.times)} 번이면 선물이 {gifts.all}개입니다. 드릴 때마다 한 사람만 홍삼을 사면 홍삼은 {gifts.red}개이고, {gifts.all}개에서 {gifts.red}개를 뺀 {gifts.other}개는 다른 선물이 됩니다.</p>}
        <p><b>이어서 드십니다.</b> 앞 상자가 남아 있는데 새 상자가 오면 이어서 드시는 것으로 셌습니다. 홍삼이 나쁘다는 말이 아니라, 형제끼리 말하지 않으면 이만큼 쌓인다는 셈입니다.</p>
        {red && (
          <>
            <p><b>며칠 치인지 적은 답 {days}편.</b> {asked(red.dose.read)} 가운데 정관장이나 홍삼이 나온 {red.dose.answers}편에서 ‘30일분, 한 달 치’처럼 날수로 적은 말을 찾았습니다.{unsure > 0 && ` 규칙이 가르지 못한 답 ${unsure}편은 아래에서 직접 봐 주세요.`}{lines.length > 0 && " 홍삼을 두고 날수나 하루에 드시는 양을 말한 문장은 이것이 모두입니다."}</p>
            {lines.length > 0 && <ul>{lines.map(said)}</ul>}
          </>
        )}
      </details>
    </div>
  );
}
