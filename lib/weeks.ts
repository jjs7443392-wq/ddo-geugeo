import type { Left } from "./left";
import { cases, firstBrands, leads, unsure } from "./odds";
import type { Question } from "./types";
import { josa, ko, koreanDate } from "./words";

/** 한 주의 답에서 형제 셋이 서로 다른 AI에게 물었을 때. known: 첫 추천이 기록된 AI, top과 same: 가장 많은 곳이 맨 먼저 권한 브랜드와 그 수, all: 셋씩 짝지은 경우, hit: 둘 이상이 같은 걸 사 오는 경우, said: AI마다 맨 먼저 권한 브랜드, blank: 맨 먼저가 기록에 없어 뺀 AI, left: 홍삼을 말한 답과 남은 양을 말한 문장 */
export type Week = { week: string; known: number; top: string; same: number; all: number; hit: number; said: { ai: string; gift: string }[]; blank: string[]; left?: Left };
/** 다 같이 볼 주의 수. 이번 주까지 아홉 주 */
export const WEEKS = 9;
/** 이보다 적게 모이면 '몇 주 동안'이라고 말하지 않는다 */
export const ENOUGH = 4;

/** 그 주의 답을 센다. 셋이 물을 만큼 첫 추천이 기록되지 않은 주는 없는 것으로 친다 */
export function weekOf(q: Question, week: string, left?: Left): Week | null {
  const { all, near } = cases(q, 3);
  if (!all) return null;
  const first = firstBrands(q);
  const count = (name: string) => first.filter((n) => n === name).length;
  const top = [...new Set(first)].sort((a, b) => count(b) - count(a))[0]!;
  const said = leads(q).map(({ ai }, i) => ({ ai: ai.label, gift: first[i]! }));
  return { week, known: first.length, top, same: count(top), all, hit: near, said, blank: unsure(q), ...(left && { left }) };
}

export type Tally = { weeks: number; all: number; hit: number };
export const tally = (list: Week[]): Tally => ({ weeks: list.length, all: list.reduce((n, w) => n + w.all, 0), hit: list.reduce((n, w) => n + w.hit, 0) });

/** 열에 몇인지. "열에 아홉은", 모두면 "모두". 다섯이 안 되면 자주 겹친다고 말하지 않으려고 없는 것으로 친다 */
export function tenth(t: Pick<Tally, "all" | "hit">): string | null {
  const n = Math.min(9, Math.round((t.hit / t.all) * 10));
  return !t.all || n < 5 ? null : t.hit === t.all ? "모두" : `열에\u00a0${ko(n)}`;
}
/** "지난 아홉 주, 열에 아홉은 문이 안 닫힙니다" */
export function weeksLine(list: Week[]): string {
  const { weeks, all, hit } = tally(list);
  return hit === all ? `${ko(weeks)} 주 내내 문이 안\u00a0닫혔습니다` : hit ? `지난 ${ko(weeks)} 주, ${tenth({ all, hit }) ?? `${all}가지 가운데 ${hit}가지`}${tenth({ all, hit }) ? "은" : "는"} 문이 안\u00a0닫힙니다` : `${ko(weeks)} 주 내내 문이 닫혔습니다`;
}
/** 장롱 하나를 말로 읽어 줄 때 */
export const weekLine = (w: Week) => `${koreanDate(w.week)} 주: AI ${ko(w.known)} 곳 가운데 ${ko(w.same)} 곳이 ${josa(w.top, "을", "를")} 맨 먼저 권해, 셋이 묻는 ${w.all}가지 가운데 ${w.hit}가지에서 문이 안 닫힙니다`;
