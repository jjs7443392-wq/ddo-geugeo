"use client";

import { useState } from "react";
import { restOf } from "@/lib/door";
import { shortLabel } from "@/lib/verdict";
import { tally, weekLine, weeksLine, ENOUGH, WEEKS, type Week } from "@/lib/weeks";
import { dotDate, josa, ko, koreanDate, names } from "@/lib/words";
import { From } from "./From";

/** 주마다 장롱 하나. 그 주에 AI마다 맨 먼저 권한 상자를 넣고, 셋씩 짝지은 경우를 모두 세어 몇 번 겹치는지 적는다. 장롱을 누르면 그 주에 어느 AI가 무엇을 권했는지 아래에 나온다 */
export function Weeks({ list, slug, week }: { list: Week[]; slug: string; week: string }) {
  const [at, setAt] = useState(list.at(-1)?.week);
  if (list.length < ENOUGH) return null;
  const { all, hit } = tally(list);
  return (
    <section className="weeks" id="weeks">
      <h2>{weeksLine(list)}</h2>
      <p>형제 셋이 저마다 다른 AI에게 묻는다고 치고 답을 셋씩 짝지으면 {all}가지입니다. 그 가운데 {hit}가지에서 둘 이상이 같은 브랜드를 맨 먼저 듣습니다. 산 사람을 센 수는 아닙니다. <From slug={slug} week={list.at(-1)?.week ?? week} since={list[0]!.week} /></p>
      <ol>
        {[...list].reverse().map((w) => (
          <li key={w.week}>
            <button type="button" aria-pressed={w.week === at} aria-label={weekLine(w)} onClick={() => setAt(w.week)}>
              <Mini week={w} />
              <b>{dotDate(w.week)}</b>
              <small>{w.all} 중 {w.hit}</small>
            </button>
          </li>
        ))}
      </ol>
      <div className="who" aria-live="polite">
        {list.map((w) => (
          <div key={w.week} hidden={w.week !== at}>
            <h3>{koreanDate(w.week)} 주에 맨 먼저 권한 이름</h3>
            <ul>{byGift(w).map(([gift, ais]) => <li key={gift} data-on={ais.length > 1 || undefined}><b>{gift}</b> <span>{ais.map(shortLabel).join(", ")}</span></li>)}</ul>
            {w.blank.length > 0 && <p className="fine">{josa(names(w.blank.map(shortLabel)), "은", "는")} 맨 먼저 권한 이름이 기록에 없어 뺐습니다.</p>}
          </div>
        ))}
      </div>
      <p className="fine">장롱을 누르면 그 주의 답이 나옵니다. {list.length < WEEKS && `답을 받지 못한 ${ko(WEEKS - list.length)} 주는 빼고 셌습니다. `}새 주의 답이 나오면 맨 앞에 장롱이 하나 걸립니다.</p>
    </section>
  );
}

/** 이름마다 그것을 맨 먼저 권한 AI들. 많은 곳이 권한 이름부터 */
const byGift = (w: Week) =>
  [...new Set(w.said.map((s) => s.gift))].map((gift): [string, string[]] => [gift, w.said.filter((s) => s.gift === gift).map((s) => s.ai)]).sort((a, b) => b[1].length - a[1].length);

function Mini({ week: w }: { week: Week }) {
  const boxes = Array.from({ length: w.known }, (_, i) => i < w.same);
  return (
    <div className="cabinet" aria-hidden="true">
      <img src="/clay/closet.webp" width={900} height={1140} loading="lazy" alt="" />
      <div className="inside" style={{ "--k": Math.min(1, 6 / w.known) } as React.CSSProperties}>
        {boxes.map((red, i) => <div className="box" key={i} style={{ "--turn": "0deg" } as React.CSSProperties}><img src={`/clay/box-${red ? "red" : "moss"}.webp`} width={480} height={153} loading="lazy" alt="" /></div>)}
      </div>
      <div className="doors" data-at={w.hit ? "stuck" : "shut"} style={{ "--rest": `${restOf(w.same, false)}deg` } as React.CSSProperties}>
        {(["left", "right"] as const).map((side) => <div className="leaf" data-side={side} key={side}><img src={`/clay/door-${side}.webp`} width={420} height={1110} loading="lazy" alt="" /></div>)}
      </div>
    </div>
  );
}
