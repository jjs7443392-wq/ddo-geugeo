"use client";

import { useState } from "react";
import { canAhead, googleEvent, planLink, toIcs } from "@/lib/calendar";
import { canLunar, daysBetween, lastDay, nextDates, today, type When } from "@/lib/dates";
import { isVisit, RECEIVERS, used, whenOf, type Plan } from "@/lib/plan";
import { dday, eventName, josa, kindName, koreanDate, koreanDay, planTitle } from "@/lib/words";

const KINDS: When["kind"][] = ["lunar", "solar", "seol", "parents", "chuseok"];

type Props = { plan: Plan; onChange: (next: { to: string } | { when: When }) => void; onOther: (to: string) => void };

export function DateDesk({ plan, onChange, onOther }: Props) {
  const [said, setSaid] = useState("");
  const [other, setOther] = useState("");
  const now = today();
  const visit = isVisit(plan.to);
  const when = whenOf(plan);
  const dates = when ? nextDates(when, now, 5) : [];
  const [next] = dates;
  const birthday = when?.kind === "lunar" || when?.kind === "solar" ? when : null;

  const link = typeof window === "undefined" ? "" : planLink(window.location.origin, plan);
  const google = when && googleEvent({ to: plan.to, when, link, from: now });

  /** 달을 바꾸면 그 달에 없는 날은 마지막 날로 맞춘다 */
  function setBirthday(kind: "lunar" | "solar", month: number, day: number) {
    setSaid("");
    onChange({ when: { kind, month, day: Math.min(day, lastDay(kind, month)) } });
  }
  function setKind(kind: When["kind"]) {
    if (kind === "lunar" || kind === "solar") return setBirthday(kind, birthday?.month ?? 3, birthday?.day ?? 15);
    setSaid("");
    onChange({ when: { kind } });
  }

  function save() {
    if (!when) return;
    const file = new Blob([toIcs({ id: plan.id, to: plan.to, when, link, from: now, at: plan.whenAt })], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = `${eventName(plan.to, when)}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    setSaid("달력 파일을 만들었습니다. 받은 파일을 열면 5년치 날짜와 알림이 들어갑니다. 날짜를 고쳐 다시 넣는 것이면 전에 넣은 일정은 지워 주세요.");
  }

  return (
    <section className="date" id="when">
      <h2>{next ? `${koreanDay(next)}, ${dday(daysBetween(now, next))}` : visit ? "누구에게 드리나요?" : "누구에게 언제 드리나요?"}</h2>
      <div className="row">
        <select aria-label="받는 분" value={plan.to} onChange={(e) => (used(plan) ? setOther(e.target.value) : onChange({ to: e.target.value }))}>
          {(RECEIVERS.includes(plan.to) ? RECEIVERS : [plan.to, ...RECEIVERS]).map((t) => <option key={t}>{t}</option>)}
        </select>
        {!visit && <select aria-label="무슨 날" value={when?.kind ?? ""} onChange={(e) => setKind(e.target.value as When["kind"])}>
          {!when && <option value="">무슨 날인가요?</option>}
          {KINDS.filter((k) => canLunar() || k === "solar" || k === "parents").map((k) => <option key={k} value={k}>{kindName(k, plan.to)}</option>)}
        </select>}
        {birthday && (
          <>
            <select aria-label="월" value={birthday.month} onChange={(e) => setBirthday(birthday.kind, Number(e.target.value), birthday.day)}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
            </select>
            <select aria-label="일" value={birthday.day} onChange={(e) => setBirthday(birthday.kind, birthday.month, Number(e.target.value))}>
              {Array.from({ length: lastDay(birthday.kind, birthday.month) }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}
            </select>
          </>
        )}
      </div>
      {other && (
        <div className="say" role="alert">
          <p>{planTitle(plan)} 목록에 이미 적어 둔 것이 있습니다. {josa(other, "은", "는")} 따로 적으시겠어요?</p>
          <div className="acts">
            <button type="button" className="sub" onClick={() => { setOther(""); onOther(other); }}>{other} 목록 따로 열기</button>
            <button type="button" className="link" onClick={() => { setOther(""); onChange({ to: other }); }}>적은 것까지 {other} 것으로 바꾸기</button>
            <button type="button" className="link" onClick={() => setOther("")}>그만두기</button>
          </div>
        </div>
      )}
      {when && next && (
        <>
          {when.kind !== "solar" && when.kind !== "parents" && (
            <p>앞으로 5년은 양력으로 {dates.map((d) => `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`).join(", ")}입니다.{birthday && ` 윤달은 빼고 셉니다.${birthday.day === 30 ? " 그 달에 30일이 없는 해는 29일로 봅니다." : ""}`}</p>
          )}
          <div className="acts">
            <button type="button" className="sub" onClick={save}>휴대폰 달력에 5년치 넣기</button>
            {google && <a className="link" href={google.url} target="_blank" rel="noreferrer">구글 달력에는 {koreanDate(google.day)}{google.ahead && "(2주 전)"} 하루만 넣기</a>}
          </div>
          <p role="status">{said || `${canAhead(next, now) ? "2주 전 아침과 그날 아침에 알려 드립니다." : "이번에는 2주 전 아침이 지나 그날 아침에만 알려 드리고, 다음 해부터는 2주 전에도 알려 드립니다."} 누르면 새로 잰 AI 답과 찜 목록이 열립니다. 식구 이름과 찜한 선물은 달력에 넣지 않습니다.`}</p>
        </>
      )}
    </section>
  );
}
