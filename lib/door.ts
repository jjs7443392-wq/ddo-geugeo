import type { Piled } from "./story";
import type { Mood } from "./verdict";
import { josa, ko } from "./words";

/** 장롱에 남은 상자 가운데, 같은 이름이 또 있어 문이 걸리는 것 */
export const caught = (stay: Piled[]) => stay.filter((b) => b.same && stay.some((o) => o !== b && o.label === b.label));
/** 이름마다 하나씩만 남기려면 빼야 하는 것 */
export const spare = (stay: Piled[]) => stay.filter((b, i) => b.same && stay.findIndex((o) => o.label === b.label) < i);

/** 문을 닫아 본 결과 한 줄. all: 처음에 쌓여 있던 상자 수 */
export function doorLine(stay: Piled[], all: number): string {
  const hit = caught(stay);
  if (!hit.length) return stay.length < all ? "하나만 남기니 닫힙니다" : "겹친 상자가 없어 닫힙니다";
  const count = (label: string) => hit.filter((b) => b.label === label).length;
  const top = [...new Set(hit.map((b) => b.label))].sort((a, b) => count(b) - count(a))[0]!;
  if (count(top) === all) return `${ko(all)}\u00a0상자가 다 ${josa(top, "이라", "라")} 안\u00a0닫힙니다`;
  return `${josa(top, "이", "가")} ${ko(count(top))}\u00a0상자라 안\u00a0닫힙니다`;
}

/** 질문과 선물 화면의 문. 맨 먼저 권한 곳이 둘 이상이면 걸리고, 잘 안 겹치는 선물이면 안을 보여 준 뒤 닫힌다. 셀 수 없으면 열어 둔다 */
export const doorBy = (first: number, mood: Mood) => (first > 1 ? { at: "stuck" as const, over: first } : mood === "smile" ? { at: "shut" as const, wait: 1600 } : undefined);

/** 걸린 문이 멈추는 각도. 겹친 상자가 하나 줄 때마다 조금씩 더 닫힌다 */
export const restOf = (over: number) => Math.min(67, 52 + over * 2.5);
