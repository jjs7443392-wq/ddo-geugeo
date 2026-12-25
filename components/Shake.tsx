"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { outIcs } from "@/lib/calendar";
import { addDays, today } from "@/lib/dates";
import { MAKER_PACK, packsSaid, type Dose } from "@/lib/dose";
import { DAY_NAME, lastTime, leftOf, ORDER, type Birth, type Given } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { sendText, type Sent } from "@/lib/send";
import { after, arrived, boxFrom, boxNote, boxOf, codeOfBox, howLine, isGuess, poured, sample, shaken, sizeLine, type Buy } from "@/lib/shake";
import { savedBirth, savedLeft, saveLeft } from "@/lib/store";
import { COUNT, MOM } from "@/lib/story";
import { josa, ko, koreanDate, wantPath, whole } from "@/lib/words";
import { From } from "./From";
import { Play, type Hush } from "./play";
import { Sizes } from "./Sizes";

/** closed: 닫힌 상자, open: 흔들어 연 상자, day: 다음에 드리는 날까지 넘긴 뒤, 그다음은 새로 산 상자를 부은 뒤 */
type Step = "closed" | "open" | "day" | Buy;
type Say = { title: string; lead: string };
/** 누구의 상자인지: 보기로 둔 것, 이 휴대폰에 적어 둔 우리 집 것, 식구가 단톡방에 보낸 우리 집 것, 식구가 보낸 보기 */
type Whose = "sample" | "ours" | "sent" | "shown";
const LEAD: Record<Whose, string> = { sample: "지난번 것이 남았을지 모릅니다.", ours: "적어 두신 우리 집 상자입니다.", sent: "식구가 단톡방에 보낸 상자입니다.", shown: "식구가 보기로 보낸 상자입니다." };
const CUT = "받은 주소가 잘려 식구가 보낸 상자를 못 열었습니다.";
const SAID: Record<Sent, string> = { sent: "보냈습니다. 식구가 열면 똑같은 상자가 나옵니다.", copied: "글과 주소를 복사했습니다. 단톡방에 붙여 넣으세요.", stopped: "", failed: "복사하지 못했습니다. 주소창의 주소를 길게 눌러 보내 주세요." };

type Props = {
  dose: Dose | null;
  /** 찜할 때 적을 이름 */
  gift: string;
  /** "AI 여섯 곳이 모두 정관장부터 권합니다." 겹치지 않은 주에는 없음 */
  ahead: string | null;
  week: string;
  top: React.ReactNode;
  now: string;
};

/** 사기 전에 흔들어 보는 상자. 지난번에 드린 홍삼이 오늘 몇 포 남았는지 소리와 움직임으로 먼저 알려 준다 */
export function Shake({ dose, gift, ahead, week, top, now: built }: Props) {
  const [now, setNow] = useState(built);
  const [birth, setBirth] = useState<Birth | null>(null);
  const [whose, setWhose] = useState<Whose>("sample");
  const [given, setGiven] = useState<Given>(() => sample(dose, built));
  const [step, setStep] = useState<Step>("closed");
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState("");
  const [lift, setLift] = useState(0);
  /** 새로 산 것까지 넣고 뚜껑을 얹었는지 */
  const [lid, setLid] = useState(false);
  const [note, setNote] = useState("");
  /** 열어 둔 화면에서 식구가 보낸 다른 상자를 누르면 새로 연다 */
  const [turn, setTurn] = useState(0);
  const [hand, setHand] = useState(false);
  /** 흔들었는데 소리가 안 났으면 그 까닭 */
  const [mute, setMute] = useState<Hush>("");
  /** 식구가 보낸 주소가 잘려 그 상자를 못 열었는지 */
  const [cut, setCut] = useState(false);
  /** 아이폰이 물었을 때 움직임을 쓰지 말라고 했는지 */
  const [barred, setBarred] = useState(false);
  const play = useRef<Play | null>(null);
  const [canvas, tray, mover] = [useRef<HTMLCanvasElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const from = useRef<{ x: number; y: number } | null>(null);
  const acts = useRef<HTMLDivElement>(null);
  /** 누른 단추가 사라지면 그 자리에 온 단추로 초점을 옮긴다. 화면을 읽어 주는 기기와 자판으로 쓸 때 처음으로 튕기지 않게 한다 */
  const pressed = useRef(false);

  const box = boxOf(given, birth, now);
  /** 이번에도 지난번에 사 온 사람 수만큼. 혼자 드렸으면 둘이 겹치는 것부터 */
  const kids = Math.max(2, given.boxes);

  useEffect(() => {
    const [day, was, born] = [today(), savedLeft(), savedBirth()];
    const sent = boxFrom(window.location.hash, day);
    const g = sent ?? was ?? sample(dose, day);
    setCut(!sent && /^#s(=|$)/.test(window.location.hash));
    setNow(day);
    setBirth(born);
    setWhose(sent && !(was && codeOfBox(was) === codeOfBox(sent)) ? (isGuess(window.location.hash) ? "shown" : "sent") : was ? "ours" : "sample");
    setGiven(g);
    const p = new Play({ canvas: canvas.current!, tray: tray.current!, mover: mover.current! }, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const { left, all } = leftOf(g, day);
    p.fill(left, all);
    p.onShaken = () => {
      setHand(p.sensing && !p.calm);
      setMute(p.hush);
      setStep((s) => (s === "closed" ? "open" : s));
    };
    p.onFit = () => setLift((was) => (was ? Math.max(18, p.peak()) : 0));
    play.current = p;
    setStep("closed");
    setBusy(false);
    setLift(0);
    setCount("");
    setNote("");
    const again = () => setTurn((n) => n + 1);
    // 열어 둔 채 날이 바뀌었으면 돌아왔을 때 오늘 남은 만큼 다시 채운다
    const back = () => document.visibilityState === "visible" && today() !== day && again();
    window.addEventListener("hashchange", again);
    window.addEventListener("pageshow", back);
    document.addEventListener("visibilitychange", back);
    return () => {
      window.removeEventListener("hashchange", again);
      window.removeEventListener("pageshow", back);
      document.removeEventListener("visibilitychange", back);
      p.destroy();
    };
  }, [dose, turn]);

  useEffect(() => {
    if (busy || !pressed.current) return;
    pressed.current = false;
    if (document.activeElement === document.body) acts.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }, [step, busy]);

  /** 상자나 단추를 누르면 소리와 기울기를 켠다. 다른 화면으로 가는 링크를 누를 때는 묻지 않는다 */
  async function allow() {
    const ok = await play.current?.allow();
    // 마우스를 쓰는 컴퓨터에는 어차피 흔들 것이 없다
    setBarred(ok === false && window.matchMedia("(pointer: coarse)").matches);
    setHand(!!play.current?.sensing && !play.current.calm);
  }
  /** 화면을 아래로 밀어 둔 채 단추를 눌렀으면 바뀔 글과 상자가 다시 보이게 올린다. 안 보이는 상자는 움직이지 않는다 */
  const show = () => tray.current?.closest("section")?.querySelector("h1")?.scrollIntoView({ block: "nearest", behavior: play.current?.calm ? "auto" : "smooth" });
  /** 아이폰은 처음 누르면 움직임을 써도 되는지 묻는다. 창 뒤에서 상자가 먼저 열리지 않게 답을 듣고 나서 흔든다 */
  async function start() {
    show();
    if (step === "closed") setBusy(true);
    // 허락 창이 답을 돌려주지 않는 브라우저에서도 상자는 열린다. 늦게라도 답하면 한 번 더 흔든다
    const asked = allow().then(() => true);
    const quick = await Promise.race([asked, new Promise<false>((go) => setTimeout(() => go(false), 8000))]);
    play.current?.shake();
    if (!quick) void asked.then(() => play.current?.shake());
    setTimeout(() => setMute(play.current?.hush ?? ""), 900);
    if (step !== "closed") return;
    setTimeout(() => (setStep("open"), setBusy(false)), 900);
  }
  function untilNext() {
    show();
    setNote("");
    const n = box.next!;
    setBusy(true);
    const each = given.eaters;
    play.current?.eat(
      box.left - n.left,
      (done) => setCount(`${koreanDate(addDays(now, Math.min(n.days, Math.ceil(done / each))))}, ${box.left - done}포`),
      () => (setCount(""), setBusy(false), setStep("day")),
    );
  }
  function buy(how: Buy) {
    show();
    setNote("");
    const p = play.current;
    const { added, total } = after(box, given, how, kids);
    if (how === "each") {
      setBusy(true);
      setLid(false);
      // 다 쏟아지면 몇 포인지부터 말하고, 가라앉으면 뚜껑을 얹어 본다
      p?.pour(added, () => (setBusy(false), setStep("each")), () => {
        setLid(true);
        setLift(total > box.all ? Math.max(18, p.peak()) : 0);
        setTimeout(() => p.knock(), 380);
      });
      return;
    }
    setLid(true);
    setStep(how);
    p?.keep(added, total > box.all);
    setLift(p && total > box.all ? Math.max(18, p.peak()) : 0);
    setTimeout(() => p?.knock(), 420);
  }
  /** 상자를 새로 채우고 처음이나 흔든 다음으로 돌아간다 */
  function reset(g: Given, to: Step = "open", born = birth) {
    const { left, all } = leftOf(g, now);
    setGiven(g);
    setBirth(born);
    setStep(to);
    setBusy(false);
    setCount("");
    setLift(0);
    setNote("");
    play.current?.fill(left, all);
  }
  function change(next: Partial<Given>) {
    // 받은 상자를 보다가 고치면, 전에 적어 둔 우리 집 상자에서 그 칸만 바꾼다. 식구의 것으로 덮지 않는다
    const g = { ...((whose === "sent" || whose === "shown") && savedLeft() || given), ...next };
    saveLeft(g);
    setWhose("ours");
    forget();
    reset(g);
    play.current?.shake(500);
  }
  /** 주소에 받은 상자가 남아 있으면 다시 열 때 그것이 우리 집 상자를 가린다 */
  const forget = () => window.location.hash && window.history.replaceState(null, "", window.location.pathname + window.location.search);
  async function tell() {
    const guess = whose === "sample" || whose === "shown";
    const code = codeOfBox(given, guess);
    const sent = await sendText(boxNote(box, given, guess), `${window.location.origin}/${code}`);
    // 복사하지 못했으면 주소창에서 바로 보낼 수 있게 상자를 주소에 담는다
    if (sent === "failed") window.history.replaceState(null, "", code);
    setNote(SAID[sent]);
  }
  function save() {
    const file = new Blob([outIcs({ out: leftOf(given, now).out, link: `${window.location.origin}/`, from: now, at: Date.now() })], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "엄마 홍삼 떨어지는 날.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setNote("달력 파일을 만들었습니다. 받은 파일을 열면 그날 아침 9시에 알려 드립니다. 안 받아졌으면 크롬이나 사파리에서 열어 다시 눌러 주세요.");
  }

  const how = step === "each" || step === "one" || step === "rest" ? step : null;
  const say: Say =
    step === "closed"
      ? { title: "엄마 댁 홍삼, 사기\u00a0전에 흔들어\u00a0보세요", lead: `${cut ? CUT : LEAD[whose]} 단추를 누르고 휴대폰을 흔들면 남은 만큼 소리가 납니다.` }
      : step === "open" ? shaken(box, given, now) : step === "day" ? arrived(box, given) : poured(box, given, how!, kids);
  const seen = step === "closed" || step === "open" ? box.left : step === "day" ? box.next!.left : after(box, given, how!, kids).total;
  /** 하나만 더해도 넘칠 때는 다른 선물을 먼저 권한다 */
  const over = lift > 0;
  const mom = step === "each" || over ? { mood: "blank", says: MOM.all } : step === "one" ? { mood: "smile", says: MOM.mine } : step === "rest" ? { mood: "smile", says: "이번엔 뭐니?" } : { mood: step === "day" && box.next!.left > 0 ? "side" : "smile", says: "" };
  const again = <button type="button" className="main" onClick={() => buy("each")} disabled={busy}>{busy ? "들고 오는 중" : `${josa(COUNT[kids]!, "이", "가")} 또 사 오면?`}</button>;
  const day = box.next?.name ?? "";

  return (
    <section className="shake" data-step={step} data-full={step === "each" || over || undefined} data-busy={busy || undefined} onClickCapture={(e) => {
      // 소리가 막혀 있을 때는 단추가 아닌 데를 눌러도 켠다
      if (!(e.target as Element).closest(mute ? "section" : "button") || (e.target as Element).closest("a")) return;
      // 자판이나 화면을 읽어 주는 기기로 눌렀을 때만 초점을 옮긴다
      pressed.current = e.detail === 0;
      setMute("");
      void allow();
    }}>
      {top}
      <div className="speak" aria-live="polite">
        <h1>{whole(say.title)}</h1>
        <p>{whole(say.lead)}</p>
      </div>
      <div
        className="table"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button) return;
          from.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
          if (e.pointerType === "mouse") void allow();
        }}
        onPointerMove={(e) => from.current && play.current?.drag({ x: e.clientX - from.current.x, y: e.clientY - from.current.y })}
        onPointerUp={() => {
          from.current = null;
          play.current?.drag(null);
          // 손가락은 뗄 때에야 누른 것으로 친다
          void allow();
        }}
        onPointerCancel={() => ((from.current = null), play.current?.drag(null))}
      >
        <img className="peek" src={`/clay/mom-${mom.mood}.webp`} width={400} height={563} alt="" draggable={false} />
        {mom.says && <span className="word">{mom.says}</span>}
        <div className="mover" ref={mover}>
          <div className="tray" ref={tray} />
          <canvas ref={canvas} role="img" aria-label={step === "closed" ? "닫힌 홍삼 상자" : `홍삼 ${seen}포가 든 상자`} />
          <div className="face"><b>{whose === "ours" ? "우리 집" : "엄마 댁"} 홍삼</b><span>{given.day === "other" ? koreanDate(given.date) : DAY_NAME[given.day]}에 드린 {ko(given.boxes)}&nbsp;상자</span></div>
          <div className="lid" style={{ "--lift": `${-lift}px` } as React.CSSProperties} data-on={step === "closed" || (!!how && lid) || undefined} data-tilt={over || undefined} />
        </div>
        {count && <p className="tally" aria-hidden="true">{whole(count)}</p>}
      </div>
      <div className="ground">
      <div className="acts" ref={acts}>
        {step === "closed" && <button type="button" className="main" onClick={start} disabled={busy}>{busy ? "흔드는 중" : "흔들어 보기"}</button>}
        {step === "open" && (box.left > 0 && box.next ? <button type="button" className="main" onClick={untilNext} disabled={busy}>{day}까지 하루 {given.eaters > 1 ? "두" : "한"} 포씩 드시면?</button> : again)}
        {step === "day" && again}
        {step === "each" && <><button type="button" className="main" onClick={() => buy("one")}>한 사람만 사기</button><button type="button" className="sub" onClick={() => buy("rest")}>다른 선물로</button></>}
        {step === "one" && !over && <><Link className="main" href={wantPath(gift)}>내가 산다고 찜하기</Link><button type="button" className="sub" onClick={() => buy("rest")}>다른 선물로</button></>}
        {step === "one" && over && <><button type="button" className="main" onClick={() => buy("rest")}>다른 선물로</button><Link className="sub" href={wantPath(gift)}>그래도 찜하기</Link></>}
        {step === "rest" && <><Link className="main" href={`/q/${PARENTS}#alone`}>AI 한 곳만 말한 선물 보기</Link><button type="button" className="sub" onClick={() => buy("one")}>한 사람만 사기</button></>}
        {(step === "open" || step === "day") && <button type="button" className="link" onClick={start} disabled={busy}>다시 흔들기</button>}
      </div>
      <p className="fine src-line">
        <span role="status">{note}</span>
        {note ? null
          : step === "closed" ? "소리를 켜 두세요. 상자를 손가락으로 잡고 흔들어도 됩니다."
          : mute === "tap" ? "상자를 한 번 누르고 다시 흔들면 소리도 납니다."
          : mute === "late" ? "소리를 아직 받지 못했습니다. 조금 뒤에 다시 흔들어 보세요."
          : step === "open" ? <>{sizeLine(dose) ? <Sizes dose={dose} week={week} /> : given.pack === MAKER_PACK ? "답에 상자 크기가 없는 주라 제조사 상품의 30포로 셌습니다." : howLine(given)}{hand ? " 휴대폰을 기울이면 한쪽으로 쏠립니다." : barred && " 휴대폰의 움직임을 쓰지 못하니 상자를 손가락으로 잡고 흔들어 보세요."}</>
          : step === "day" ? howLine(given)
          : ahead ? <>엄마 선물을 물으면 {ahead} <From slug={PARENTS} week={week} /></> : howLine(given)}
      </p>
      {step !== "closed" && <div className="more">
        <details className="ours">
          <summary>{whose === "ours" ? "우리 집 상자 고치기" : "우리 집으로 바꾸기"}</summary>
          <Ours given={given} birth={birth} dose={dose} now={now} onChange={change} />
          <p className="fine">이 휴대폰에만 적어 둡니다.{whose === "ours" && <> <button type="button" className="link" onClick={() => { saveLeft(null); setWhose("sample"); forget(); reset(sample(dose, now)); }}>지우기</button></>}</p>
          {box.left > 0 && <button type="button" className="sub" onClick={save}>떨어지는 날 휴대폰 달력에 넣기</button>}
        </details>
        {(step !== "open" || whose === "ours") && <button type="button" className="link" onClick={tell}>이 상자, 단톡방에 보내기</button>}
        {ahead && step !== "open" && step !== "day" && <Link className="link" href="/door">형제가 저마다 AI에게 물으면?</Link>}
        {how && <button type="button" className="link" onClick={() => reset(given, "closed")}>처음부터</button>}
      </div>}
      </div>
    </section>
  );
}

/** 우리 집 상자: 마지막으로 드린 날, 상자 수, 한 상자의 포 수, 드시는 분 */
function Ours({ given, birth, dose, now, onChange }: { given: Given; birth: Birth | null; dose: Dose | null; now: string; onChange: (g: Partial<Given>) => void }) {
  const [other, setOther] = useState(false);
  const past = ORDER.flatMap((day) => {
    const date = lastTime(day, birth, now);
    return date ? [{ day, date }] : [];
  }).sort((a, b) => (a.date < b.date ? 1 : -1));
  const packs = [...new Set([given.pack, ...packsSaid(dose).map((p) => p.count), 30])].sort((a, b) => a - b).slice(0, 4);
  const asks = other || given.day === "other";
  const row = (label: string, list: number[], at: number, unit: (n: number) => string, set: (n: number) => void) => (
    <div className="line" role="group" aria-label={label}>
      <span>{label}</span>
      {list.map((n) => <button type="button" key={n} aria-pressed={at === n} onClick={() => set(n)}>{unit(n)}</button>)}
    </div>
  );
  return (
    <>
      <div className="chips" role="group" aria-label="홍삼을 마지막으로 드린 날">
        {past.map(({ day, date }) => <button type="button" key={day} aria-pressed={!asks && given.day === day} onClick={() => (setOther(false), onChange({ day, date }))}>{DAY_NAME[day]} <small>{koreanDate(date)}</small></button>)}
        <button type="button" aria-pressed={asks} onClick={() => setOther(true)}>다른 날</button>
      </div>
      {asks && <label className="own-day">드린 날 <input type="date" max={now} value={given.day === "other" ? given.date : ""} onChange={(e) => e.target.value && e.target.value <= now && onChange({ day: "other", date: e.target.value })} /></label>}
      {row("모두", [1, 2, 3, 4], given.boxes, (n) => `${n}상자`, (boxes) => onChange({ boxes }))}
      {row("한 상자", packs, given.pack, (n) => `${n}포`, (pack) => onChange({ pack }))}
      {row("드시는 분", [1, 2], given.eaters, (n) => `${ko(n)}\u00a0분`, (eaters) => onChange({ eaters }))}
    </>
  );
}
