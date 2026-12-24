import { restOf } from "@/lib/door";
import { tally, weekLine, weeksLine, ENOUGH, WEEKS, type Week } from "@/lib/weeks";
import { ko, koreanDate } from "@/lib/words";
import { From } from "./From";

/** 주마다 장롱 하나. 그 주에 AI마다 맨 먼저 권한 상자를 넣고, 형제 셋이 겹치는 경우를 모두 세어 문이 몇 번 안 닫히는지 적는다 */
export function Weeks({ list, slug, week }: { list: Week[]; slug: string; week: string }) {
  if (list.length < ENOUGH) return null;
  const { all, hit } = tally(list);
  const tops = [...new Set(list.map((w) => w.top))];
  return (
    <section className="weeks" id="weeks">
      <h2>{weeksLine(list)}</h2>
      <p>형제 셋이 서로 다른 AI에게 엄마 선물을 묻는 경우를 주마다 모두 세었습니다. {all}가지 가운데 {hit}가지에서 둘 이상이 같은 브랜드를 맨 먼저 듣습니다. <From slug={slug} week={list.at(-1)?.week ?? week} since={list[0]!.week} /></p>
      <ol>
        {[...list].reverse().map((w) => (
          <li key={w.week}>
            <Mini week={w} />
            <b>{koreanDate(w.week)}</b>
            <small>{w.all}가지 중 {w.hit}</small>
          </li>
        ))}
      </ol>
      <p className="fine">{tops.length === 1 ? `빨간 상자는 ${ko(list.length)} 주 모두 ${tops[0]}입니다.` : "빨간 상자는 그 주에 가장 많은 AI가 맨 먼저 권한 이름입니다."} {list.length < WEEKS && ` 답을 받지 못한 ${ko(WEEKS - list.length)} 주는 빼고 셌습니다.`} 새 주의 답이 나오면 맨 앞에 장롱이 하나 걸립니다.</p>
      <details>
        <summary>주마다 몇 곳이 무엇을 맨 먼저 권했나</summary>
        <ul>{[...list].reverse().map((w) => <li key={w.week}>{weekLine(w)}.</li>)}</ul>
      </details>
    </section>
  );
}

function Mini({ week: w }: { week: Week }) {
  const boxes = Array.from({ length: w.known }, (_, i) => i < w.same);
  return (
    <div className="cabinet" role="img" aria-label={weekLine(w)}>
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
