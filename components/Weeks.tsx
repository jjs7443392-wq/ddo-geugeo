import { restOf } from "@/lib/door";
import { weekLine, weeksLine, ENOUGH, type Week } from "@/lib/weeks";
import { ko, koreanDate } from "@/lib/words";
import { From } from "./From";

/** 주마다 장롱 하나. 그 주에 AI마다 맨 먼저 권한 상자를 넣고, 형제 셋이 겹치는 경우를 모두 세어 문이 몇 번 안 닫히는지 적는다 */
export function Weeks({ list, slug, week }: { list: Week[]; slug: string; week: string }) {
  if (list.length < ENOUGH) return null;
  const tops = [...new Set(list.map((w) => w.top))];
  return (
    <section className="weeks" id="weeks">
      <h2>{weeksLine(list)}</h2>
      <p>형제 셋이 서로 다른 AI에게 엄마 선물을 묻고, 맨 먼저 들은 것을 사 오는 경우를 주마다 모두 넣어 보았습니다. 둘 이상이 같은 브랜드를 사 오면 문이 안 닫힙니다. <From slug={slug} week={week} /></p>
      <ol>
        {[...list].reverse().map((w) => (
          <li key={w.week}>
            <Mini week={w} />
            <b>{koreanDate(w.week)}</b>
            <small>{w.all}번 중 {w.hit}번</small>
          </li>
        ))}
      </ol>
      <p className="fine">{tops.length === 1 ? `빨간 상자는 ${ko(list.length)} 주 모두 ${tops[0]}입니다.` : "빨간 상자는 그 주에 가장 많은 AI가 맨 먼저 권한 이름입니다."} 새 주의 답이 나오면 맨 앞에 장롱이 하나 걸립니다.</p>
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
      <div className="doors" data-at={w.hit ? "stuck" : "shut"} style={{ "--rest": `${restOf(w.same)}deg` } as React.CSSProperties}>
        {(["left", "right"] as const).map((side) => <div className="leaf" data-side={side} key={side}><img src={`/clay/door-${side}.webp`} width={420} height={1110} loading="lazy" alt="" /></div>)}
      </div>
    </div>
  );
}
