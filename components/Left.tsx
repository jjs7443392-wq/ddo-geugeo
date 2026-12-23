"use client";

import Link from "next/link";
import { useState } from "react";
import { outIcs } from "@/lib/calendar";
import { addDays } from "@/lib/dates";
import { DAY_NAME, datesOf, lastTime, leftLine, leftOf, leftSay, ORDER, type Day, type Given, type Setup } from "@/lib/hongsam";
import { PARENTS } from "@/lib/questions";
import { saveLeft } from "@/lib/store";
import { ko, koreanDate, whole } from "@/lib/words";

/** 첫 화면 맨 위 한 줄. 적어 둔 것이 있을 때만 나온다 */
export function LeftLine({ given, now }: { given: Given | null; now: string }) {
  return given && <p className="left-line"><a href="#left">{leftLine(given, now)}</a></p>;
}

/** 지난번에 드린 날을 가까운 것부터 */
const TIMES: Day[] = [...ORDER].reverse();

type Props = { given: Given | null; onGive: (g: Given | null) => void; setup: Setup; now: string };

/** 지금 몇 포 남았을까: 마지막으로 드린 날과 상자 수로 오늘 남은 포를 센다. 이 휴대폰에만 적는다 */
export function Left({ given, onGive, setup, now }: Props) {
  const [own, setOwn] = useState(false);
  const [said, setSaid] = useState("");
  const past = TIMES.flatMap((day) => {
    const date = lastTime(day, setup.birth, now);
    return date ? [{ day, date }] : [];
  }).sort((a, b) => (a.date < b.date ? 1 : -1));

  function give(next: Partial<Given>) {
    const g: Given = { day: "chuseok", date: now, boxes: setup.kids, pack: setup.pack, eaters: setup.eaters, ...given, ...next };
    saveLeft(g);
    onGive(g);
    setSaid("");
  }
  const next = datesOf(setup, addDays(now, 1)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const say = given && leftSay(given, now, next ? { name: DAY_NAME[next.day], date: next.date } : null);
  const sum = given && leftOf(given, now);

  function save() {
    if (!sum) return;
    const file = new Blob([outIcs({ out: sum.out, link: `${window.location.origin}/`, from: now, at: Date.now() })], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "엄마 홍삼 떨어지는 날.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setSaid("달력 파일을 만들었습니다. 받은 파일을 열면 그날 아침 9시에 알려 드립니다.");
  }

  return (
    <section className="left" id="left">
      <div>
        <h2>지금 몇 포 남았을까요?</h2>
        <p id="last-time">홍삼을 마지막으로 드린 날을 누르세요.</p>
        <div className="chips" role="group" aria-labelledby="last-time">
          {past.map(({ day, date }) => <button type="button" key={day} aria-pressed={!own && given?.day === day} onClick={() => { setOwn(false); give({ day, date }); }}>{DAY_NAME[day]} <small>{koreanDate(date)}</small></button>)}
          <button type="button" aria-pressed={own || given?.day === "other"} onClick={() => setOwn(true)}>다른 날</button>
        </div>
        {(own || given?.day === "other") && (
          <label className="own-day">드린 날 <input type="date" max={now} value={given?.day === "other" ? given.date : ""} onChange={(e) => { if (!e.target.value || e.target.value > now) return; setOwn(false); give({ day: "other", date: e.target.value }); }} /></label>
        )}
        {given && (
          <div className="line" role="group" aria-label="그날 드린 상자 수">
            <span>상자 수</span>
            {[1, 2, 3, 4].map((n) => <button type="button" key={n} aria-pressed={given.boxes === n} onClick={() => give({ boxes: n })} aria-label={`${ko(n)} 상자`}>{n}</button>)}
          </div>
        )}
      </div>
      {given && say && sum && (
        <div className="sum">
          <div className="trays" role="img" aria-label={`${sum.all}포 가운데 ${sum.left}포 남음`} style={{ "--pack": given.pack } as React.CSSProperties}>
            {Array.from({ length: given.boxes }, (_, i) => <span key={i}><i style={{ width: `${Math.min(1, Math.max(0, (sum.left - i * given.pack) / given.pack)) * 100}%` }} /></span>)}
          </div>
          <div className="say" role="status">
            <h3>{whole(say.title)}</h3>
            <p>{whole(say.lead)}</p>
          </div>
          <div className="acts">
            {say.other ? <Link className="main" href={`/q/${PARENTS}#alone`}>한 곳만 말한 선물 보기</Link> : <Link className="main" href="/family">엄마 선물 찜하기</Link>}
            {sum.out > now && <button type="button" className="sub" onClick={save}>떨어지는 날 휴대폰 달력에 넣기</button>}
          </div>
          <p className="fine" role="status">{said || `한 상자 ${given.pack}포, ${given.eaters > 1 ? "두 분이 한 포씩" : "하루 한 포"}로 셌고, 이 휴대폰에만 적어 두었습니다. 다시 열면 맨 위에 남은 포가 보입니다.`} <button type="button" className="link" onClick={() => { saveLeft(null); onGive(null); setOwn(false); }}>지우기</button></p>
        </div>
      )}
    </section>
  );
}
