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
  if (!hit.length) {
    if (stay.length === all) return "겹친 상자가 없어 닫힙니다";
    const [one, ...more] = [...new Set(stay.filter((b) => b.same).map((b) => b.label))];
    return stay.length === 1 ? "하나만 남기니 닫힙니다" : one && !more.length ? `${josa(one, "을", "를")} 하나만 남기니 닫힙니다` : "겹친 상자를 빼니 닫힙니다";
  }
  const count = (label: string) => hit.filter((b) => b.label === label).length;
  const top = [...new Set(hit.map((b) => b.label))].sort((a, b) => count(b) - count(a))[0]!;
  if (count(top) === all) return `${ko(all)}\u00a0상자가 다 ${josa(top, "이라", "라")} 안\u00a0닫힙니다`;
  return `${josa(top, "이", "가")} ${ko(count(top))}\u00a0상자라 안\u00a0닫힙니다`;
}

/** 누른 상자 가운데 정말 빼도 되는 것. gone은 이미 빼기로 한 상자다. 잇달아 눌러도 이름마다 하나는 남는다 */
export function pullable(boxes: Piled[], gone: string[], keys: string[]): string[] {
  const out: string[] = [];
  for (const key of keys) if (caught(boxes.filter((b) => !gone.includes(b.ai) && !out.includes(b.ai))).some((b) => b.ai === key)) out.push(key);
  return out;
}

/** 질문과 선물 화면의 문. over(맨 먼저 권한 것이 겹친 AI 수)가 둘 이상이면 걸리고, 잘 안 겹치는 선물이면 안을 보여 준 뒤 닫힌다. 셀 수 없거나 겹칠 수도 있으면 열어 둔다 */
export const doorBy = (over: number, mood: Mood) => (over > 1 ? { at: "stuck" as const, over } : mood === "smile" ? { at: "shut" as const, wait: 1600 } : undefined);

/** 걸린 문이 멈추는 각도. 겹친 상자가 하나 줄 때마다 더 닫힌다. named: 상자에 사람 이름까지 적혀 있으면 글자가 문에 가리지 않게 조금만 닫는다 */
export const restOf = (over: number, named = true) => Math.min(67, named ? 55 + over * 2 : 43 + over * 4);
