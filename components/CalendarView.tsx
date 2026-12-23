"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { birthOf, type Given, type Red, type Setup } from "@/lib/hongsam";
import { savedBirth, savedLeft } from "@/lib/store";
import { useSetup } from "./House";
import { Left } from "./Left";
import { YearRoom } from "./YearRoom";

/** 받은 주소로 연 달력. 생신은 주소의 # 뒤에 있으면 그것, 없으면 이 휴대폰에 적어 둔 것으로 */
export function CalendarView({ first, now: built, red, week, top }: { first: Setup; now: string; red: Red | null; week?: string; top: React.ReactNode }) {
  const { setup, set, change, now } = useSetup(first, built);
  const [given, setGiven] = useState<Given | null>(null);
  useEffect(() => {
    setGiven(savedLeft());
    const birth = birthOf(new URLSearchParams(window.location.hash.slice(1)).get("b")) ?? savedBirth();
    set((s) => ({ ...s, birth }));
  }, [set]);
  return (
    <main className="got">
      <div className="bar">{top}</div>
      <YearRoom setup={setup} onChange={change} now={now} red={red} week={week} alone />
      <aside className="again-line">
        <Link href="/"><b>우리 집은 몇 남매인가요?</b> <span>AI가 맨 먼저 권한 선물을 남매가 하나씩 들고 옵니다.</span></Link>
      </aside>
      <Left given={given} onGive={setGiven} setup={setup} now={now} />
    </main>
  );
}
