import { doorBy } from "@/lib/door";
import { alone, blocking, brandAhead, leads } from "@/lib/odds";
import { head, plain } from "@/lib/shape";
import type { Gift, Question } from "@/lib/types";
import { shortLabel, type Mood } from "@/lib/verdict";
import { Doors, type Door } from "./Doors";

export type Box = { key: string; label: string; who?: string; color?: "red" | "teal" | "ochre" | "plum" | "blue" | "moss"; shake?: boolean; /** 자리만 잡고 아직 오지 않은 상자(away), 손에서 막 놓인 상자(put), 장롱에서 빼는 상자(out) */ how?: "away" | "put" | "out" };
type Props = { boxes: Box[]; mood: Mood; person?: "mom" | "sis" | "son"; empty?: string; scene?: "cabinet" | "pots"; alt: string; later?: boolean; /** 엄마 말풍선 */ says?: string; /** 장롱 문. 없으면 열어 둔다 */ door?: Door; /** 상자를 눌렀을 때. 화면을 못 보는 사람에게는 같은 일을 하는 단추가 따로 있다 */ onPull?: (key: string) => void; children?: React.ReactNode };

const PERSON = { mom: { w: 400, h: 563 }, sis: { w: 400, h: 736 }, son: { w: 400, h: 695 } };

/** 장롱에 들어가는 상자 수 */
export const ROOM = 6;

/** 그 선물을 말한 AI마다 상자 하나. 맨 먼저 말했으면 빨강, 뒤에 말했으면 노랑, 혼자 말했으면 초록. 자리가 모자라면 마지막 상자에 몇 곳이 더 있는지 적는다 */
export const boxesOf = (gift: Gift, q: Question): Box[] =>
  [...gift.said]
    .sort((a, b) => a.rank - b.rank)
    .slice(0, ROOM)
    .map((s, i): Box => ({ key: s.ai, label: shortLabel(q.ais.find((a) => a.id === s.ai)?.label ?? "") + (i === ROOM - 1 && gift.said.length > ROOM ? ` 외 ${gift.said.length - ROOM}곳` : ""), color: alone(q, gift) ? "teal" : s.rank === 1 ? "red" : "ochre" }));

/** 질문 하나의 장롱. 이름이 겹쳤으면 그 이름을 말한 AI마다 상자 하나, 이름은 다른데 브랜드가 겹쳤으면 AI마다 맨 먼저 권한 이름을 상자에 적는다 */
export function shelfOf(q: Question, mood: Mood): { boxes: Box[]; door?: Door; alt: string } {
  const [top, door] = [head(q), doorBy(blocking(q), mood)];
  const brand = brandAhead(q);
  if (!brand) return { boxes: boxesOf(top, q), door, alt: `${plain(top.name)} ${top.said.length}개가 쌓여 있고 하나마다 그걸 권한 AI 이름이 적혀 있습니다` };
  const boxes = leads(q).map(({ ai, said }, i): Box => ({ key: ai.id, ...(brand.at.includes(i) ? { label: brand.name, color: "red" } : { label: plain(said.name), color: "ochre" }) }));
  return { boxes, door, alt: `AI마다 맨 먼저 권한 ${boxes.map((b) => b.label).join(", ")} 상자가 쌓여 있습니다` };
}

/** 엄마 방(later: 오류 화면처럼 안 보일 수도 있는 그림은 미리 받지 않는다): 권한 AI(또는 찜한 식구) 수만큼 장롱에 상자가 떨어진다. children은 장롱 앞에 앉는 사람들 */
export function Stage({ boxes, mood, person = "mom", empty, scene = "cabinet", alt, later, says, door, onPull, children }: Props) {
  const p = PERSON[person];
  const style = (i: number) => ({ "--i": i, "--turn": `${[-0.6, 0.7, -0.4, 0.8, -0.7, 0.4][i % 6]}deg` }) as React.CSSProperties;
  return (
    <div className={`stage in-${scene}`} data-front={children ? true : undefined}>
      <div className="scene" role="img" aria-label={says ? `${alt}. 엄마가 “${says}”라고 말합니다` : alt}>
      {scene === "cabinet" ? (
        <div className="cabinet" data-full={boxes.length >= ROOM || undefined} data-door={door?.at} data-try={(door?.tries ?? 0) % 2} style={{ "--wait": `${door?.wait ?? 0}ms` } as React.CSSProperties}>
          <img src="/clay/closet.webp" width={900} height={1140} alt="" {...(later ? { loading: "lazy" as const } : { fetchPriority: "high" as const })} />
          <div className="inside">
            {boxes.slice(0, ROOM).map((b, i) => (
              <div className="box" key={b.key} data-shake={b.shake || undefined} data-how={b.how} style={style(i)} onClick={onPull && (() => onPull(b.key))}>
                <img src={`/clay/box-${b.color ?? "red"}.webp`} width={480} height={153} alt="" />
                <span>{b.who && <b>{b.who}</b>}<i>{b.label}</i></span>
              </div>
            ))}
            {boxes.length === 0 && empty && <p>{empty}</p>}
          </div>
          <Doors {...(door ?? { at: "open" })} />
        </div>
      ) : (
        <div className="shop">
          {boxes.slice(0, ROOM).map((b, i) => (
            <div className="pot" key={b.key} style={style(i)}>
              <img src="/clay/pot.webp" width={420} height={461} alt="" />
              <span>{b.label}</span>
            </div>
          ))}
        </div>
      )}
      <div className="person">
        <img src={`/clay/${person}-${mood}.webp`} width={p.w} height={p.h} alt="" loading={later ? "lazy" : undefined} />
        {says && <b className="bubble" key={says}>{says}</b>}
      </div>
      {children}
      </div>
    </div>
  );
}
