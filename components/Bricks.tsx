import type { WeekCount } from "@/lib/types";
import { genrankName, koreanDate } from "@/lib/words";

/** 상자 더미를 작게 줄인 표시: 빨강은 맨 먼저 말한 AI, 노랑은 뒤에 말한 AI. 순서를 모르면 갈색 */
export function Bricks({ said, asked, first }: { said: number; asked: number; first?: number }) {
  return (
    <span className="bricks" role="img" aria-label={`AI ${asked}곳 가운데 ${said}곳${first !== undefined && first < said ? `, 맨 먼저는 ${first}곳` : ""}`}>
      {Array.from({ length: asked }, (_, i) => <i key={i} data-on={i >= said ? undefined : first === undefined ? "any" : i < first ? "first" : "later"} />)}
    </span>
  );
}

const WEEK = 7 * 86_400_000;

export function Weeks({ name, slug, counts }: { name: string; slug: string; counts: WeekCount[] }) {
  const seen = counts.filter((c) => c.said > 0).length;
  const [first, last] = [counts[0], counts.at(-1)];
  if (!first || !last || counts.length < 2) return null;
  const all = seen === counts.length;
  // 빠진 주가 없을 때만 "내내"라고 한다
  const running = counts.every((c, i) => i === 0 || Date.parse(c.week) - Date.parse(counts[i - 1]!.week) === WEEK);
  const changes = counts.filter((c, i) => i > 0 && c.asked !== counts[i - 1]!.asked);
  return (
    <section className="weeks">
      <h2>{all ? (running ? `${counts.length}주 내내 나온 이름입니다` : `기록이 있는 ${counts.length}주에 모두 나왔습니다`) : `기록이 있는 ${counts.length}주 가운데 ${seen}주 나왔습니다`}</h2>
      <p>
        {all ? `${koreanDate(first.week)} 무렵에 물어본 식구도 같은 이름을 들었을 수 있습니다. 이미 사 둔 사람이 있는지 물어보세요.` : "주마다 AI가 말한 만큼 칸을 쌓았습니다."}
      </p>
      <ol className="columns" aria-label={`${name}, 주마다 말한 AI 수`}>
        {counts.map((c, i) => (
          <li key={c.week}>
            <Bricks said={c.said} asked={c.asked} />
            <small>{i === 0 || i === counts.length - 1 ? koreanDate(c.week).replace("월 ", "/").replace("일", "") : <span className="sr">{koreanDate(c.week)}</span>}</small>
          </li>
        ))}
      </ol>
      <p className="fine">
        <a href={genrankName(slug)} target="_blank" rel="noreferrer">GenRank.com {name} 기록</a>, {koreanDate(first.week)} 주부터 {koreanDate(last.week)} 주까지.
        {changes.length > 0 && ` 답을 받은 AI는 처음에 ${first.asked}곳, ${changes.map((c) => `${koreanDate(c.week)} 주부터 ${c.asked}곳`).join(", ")}입니다.`}
      </p>
    </section>
  );
}
