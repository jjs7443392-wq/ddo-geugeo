"use client";

import { useState } from "react";
import type { Case } from "@/lib/odds";
import { names } from "@/lib/words";

const COUNT: Record<number, string> = { 2: "둘", 3: "셋", 4: "넷" };

/** 몇이서 묻느냐에 따라 겹치는 경우가 얼마나 되는지 모두 세어 칸 하나씩으로 보여 준다. among: 첫 추천을 모르는 AI가 있을 때, 아는 AI의 수 */
export function Odds({ list, brands, among, children }: { list: Case[]; brands: string[]; among?: number; children: React.ReactNode }) {
  const [n, setN] = useState(list.some((c) => c.n === 3) ? 3 : (list[0]?.n ?? 0));
  const now = list.find((c) => c.n === n);
  if (!now) return null;
  const { all, hit, near } = now;
  const who = COUNT[n];
  const where = among ? `첫 추천을 아는 AI ${among}곳에 ` : "";
  return (
    <section className="odds">
      <h2 aria-live="polite">{hit === all ? `${where}${who}이 물으면, 어느 AI에게 묻든 첫 추천이 겹칩니다` : hit === 0 && near ? `${where}${who}이 저마다 물으면 ${all}가지 가운데 ${near}가지에서 브랜드가 겹칩니다` : hit === 0 ? `${where}${who}이 저마다 물으면 첫 추천은 다 다릅니다` : `${who}이 저마다 물으면 ${all}가지 가운데 ${hit}가지에서 첫 추천이 겹칩니다`}</h2>
      <div className="row" role="group" aria-label="몇이서 묻는지">
        {list.map((c) => <button type="button" className="pick" key={c.n} aria-pressed={c.n === n} onClick={() => setN(c.n)}>{COUNT[c.n]}이서</button>)}
      </div>
      <div className="cells" role="img" aria-label={`${all}가지 가운데 ${hit}가지에서 겹침${near > hit ? `, 이름은 달라도 브랜드가 같은 경우 ${near - hit}가지` : ""}`}>
        {Array.from({ length: all }, (_, i) => <i key={i} data-on={i < hit ? "same" : i < near ? "near" : undefined} />)}
      </div>
      <p>
        {who}이 서로 다른 AI에게 묻는 {all}가지를 모두 셌습니다. {hit ? "빨간 칸은 맨 먼저 들은 이름이 둘 이상 같은 경우입니다." : "맨 먼저 들은 이름이 똑같은 경우가 하나도 없습니다."}
        {near > hit && ` 노란 칸 ${near - hit}가지는 맨 먼저 들은 이름은 다르지만 브랜드(${names(brands)})가 같은 경우입니다.`} {children}
      </p>
    </section>
  );
}
