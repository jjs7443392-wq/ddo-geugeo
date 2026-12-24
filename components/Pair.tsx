"use client";

import { clashing, live, type Plan } from "@/lib/plan";
import { clashOf } from "@/lib/store";
import { momSays } from "@/lib/story";
import { josa } from "@/lib/words";
import { ROOM, Stage, type Box } from "./Stage";

/** 식구가 저마다 따로 만든 같은 분 목록이 만났다. 다른 집 분일 수도 있어 합치기 전에 묻는다 */
export function Pair({ got, mine, top, onJoin, onApart }: { got: Plan; mine: Plan; top: React.ReactNode; onJoin: () => void; onApart: () => void }) {
  const same = clashOf(mine, got);
  const claims = [...live(mine), ...live(got)];
  const meets = (gift: string) => claims.filter((c) => clashing(c.gift, gift)).length > 1;
  const boxes = [...claims].sort((a, b) => Number(meets(b.gift)) - Number(meets(a.gift))).slice(0, ROOM).map((c): Box => ({ key: c.id, who: c.who, label: c.gift, color: meets(c.gift) ? "red" : "moss" }));
  const dates = mine.when && got.when && JSON.stringify(mine.when) !== JSON.stringify(got.when);
  return (
    <div className="room">
      {top}
      <div className="hero" role="alert">
        <h1>{!same ? `${mine.to} 선물 목록이 둘입니다` : same.mine.who === same.got.who ? `두 목록에 모두 ${josa(same.got.gift, "이", "가")} 있습니다` : `${same.got.who}도 ${josa(same.got.gift, "을", "를")} 찜했습니다`}</h1>
        <p className="lead">이 휴대폰에 {mine.to} 선물 목록이 따로 있습니다. 하나로 합치면 겹친 것을 함께 볼 수 있습니다. {dates ? "적어 둔 날짜가 서로 다르니, 다른 집 목록이면 따로 두세요." : "다른 집 목록이면 따로 두세요."}</p>
        <div className="acts">
          <button type="button" className="main" onClick={onJoin}>하나로 합치기</button>
          <button type="button" className="link" onClick={onApart}>따로 두기</button>
        </div>
      </div>
      <Stage boxes={boxes} mood={same ? "blank" : "side"} says={same ? momSays(claims.map((c) => c.gift)) : undefined} door={same ? { at: "stuck", over: boxes.filter((b) => b.color === "red").length } : undefined} empty="비어 있습니다" alt={claims.length ? `두 목록을 합치면 장롱에 ${claims.map((c) => `${c.who} ${c.gift}`).join(", ")} 상자가 들어갑니다` : "빈 장롱과 엄마 인형"} />
    </div>
  );
}
