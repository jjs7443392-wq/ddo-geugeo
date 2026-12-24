"use client";

import { useEffect } from "react";
import { packOf } from "@/lib/dose";
import { START, type Red } from "@/lib/hongsam";
import { savedBirth, savedYear } from "@/lib/store";
import type { Round } from "@/lib/story";
import type { Week } from "@/lib/weeks";
import { Story } from "./Story";
import { useSetup } from "./useSetup";
import { YearRoom } from "./YearRoom";

type Props = { weeks?: Week[]; rounds: Round[]; week: string; title: string; top: React.ReactNode; /** 정관장이 첫 추천이 아닌 주에는 없고, 그때는 달력을 걸지 않는다 */ red: Red | null; now: string };

/** 엄마 집: 남매가 상자를 들고 오는 방과, 그 상자를 하루 한 포씩 센 달력이 걸린 방. 남매 수를 함께 쓴다 */
export function House({ weeks, rounds, week, title, top, red, now: built }: Props) {
  const pack = packOf(red?.dose);
  const { setup, set, change, now } = useSetup({ ...START, pack }, built);
  useEffect(() => set((s) => savedYear() ?? { ...s, birth: savedBirth() }), [set]);

  const head = <div className="tops">{top}</div>;
  if (!red) return <Story weeks={weeks} rounds={rounds} week={week} title={title} top={head} />;
  return (
    <>
      <Story
        weeks={weeks}
        rounds={rounds}
        week={week}
        title={title}
        top={head}
        year={{ pack, now }}
        onCount={(kids) => change({ kids, one: false })}
      />
      <YearRoom setup={setup} onChange={change} now={now} red={red} week={week} />
    </>
  );
}
