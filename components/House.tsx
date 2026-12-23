"use client";

import { useEffect, useState } from "react";
import { today } from "@/lib/dates";
import { packOf } from "@/lib/dose";
import { START, yearOf, type Given, type Red, type Setup } from "@/lib/hongsam";
import { savedBirth, savedLeft, savedYear, saveYear } from "@/lib/store";
import type { Round } from "@/lib/story";
import { Left, LeftLine } from "./Left";
import { Story } from "./Story";
import { MiniYear, YearRoom } from "./YearRoom";

/** 달력에서 고른 것. 처음에는 셋, 네 번, 이번 주 답에 나온 가장 작은 상자로 두고, 이 휴대폰에 적어 둔 것이 있으면 그것으로 */
export function useSetup(first: Setup, now: string) {
  const [setup, set] = useState(first);
  const [day, setDay] = useState(now);
  useEffect(() => setDay(today()), []);
  const change = (next: Partial<Setup>) =>
    set((s) => {
      const to = { ...s, ...next };
      if (to.days.length) saveYear(to);
      return to;
    });
  return { setup, set, change, now: day };
}

type Props = { rounds: Round[]; week: string; title: string; top: React.ReactNode; /** 정관장이 첫 추천이 아닌 주에는 없고, 그때는 달력을 걸지 않는다 */ red: Red | null; now: string };

/** 엄마 집: 남매가 상자를 들고 오는 방과, 그 상자를 하루 한 포씩 센 달력이 걸린 방. 남매 수를 함께 쓴다 */
export function House({ rounds, week, title, top, red, now: built }: Props) {
  const pack = packOf(red?.dose);
  const { setup, set, change, now } = useSetup({ ...START, pack }, built);
  const [given, setGiven] = useState<Given | null>(null);
  useEffect(() => {
    setGiven(savedLeft());
    set((s) => savedYear() ?? { ...s, birth: savedBirth() });
  }, [set]);

  const head = <div className="tops">{top}<LeftLine given={given} now={now} /></div>;
  if (!red) return <Story rounds={rounds} week={week} title={title} top={head} />;
  // 첫 화면의 말은 누구에게나 같게, 셋이 네 번 한 상자씩으로 센다
  const usual = yearOf({ ...START, pack }, now);
  return (
    <>
      <Story
        rounds={rounds}
        week={week}
        title={title}
        top={head}
        year={{ pack, now }}
        wall={usual && <MiniYear year={usual} />}
        onCount={(kids) => change({ kids, one: false })}
      />
      <YearRoom setup={setup} onChange={change} now={now} red={red} week={week} />
      <Left given={given} onGive={setGiven} setup={setup} now={now} />
    </>
  );
}
