import { PARENTS } from "./questions";
import type { RawResults } from "./shape";
import { sentences } from "./silence";

/**
 * 엄마 선물을 물은 답이 홍삼을 말하면서, 지난번 것이 얼마나 남았는지도 말했는지 센다.
 *
 * 1. "부모님 선물로 인기 있는 브랜드 추천해 줘"를 물은 답만 읽는다.
 * 2. 정관장이나 홍삼이 한 번이라도 나온 답을 센다(red).
 * 3. "남았다, 다 드셨다, 떨어졌다, 몇 포"처럼 남은 양을 말한 문장을 넉넉히 고른다(left). 하나라도 걸리면 화면은 0편이라고 쓰지 않는다.
 * 4. "이미 드시는 제품이 있는지 확인하세요"처럼 있는지만 보라는 문장은 따로 모아 화면에 그대로 보여 준다(have).
 */
export type LeftLine = { ai: string; text: string };
export type Left = { read: number; red: number; left: LeftLine[]; have: LeftLine[] };

const RED = /정관장|홍삼|에브리타임/;
const REMAIN = /남은|남아|남았|남겨|다 ?드[시셨신실]|다 ?먹|다 떨어|떨어[지질졌진]|얼마나 (드|먹|있|남)|비었|비워|몇 ?(포|병|상자)/;
const ALREADY = /(이미|평소)\s(\S+\s){0,3}?(드시|드셨|드렸|복용|쓰[는시고]|사용|가지고|갖고|있[는으어])/;
const CHECK = /이미|확인|여쭤|여쭙|물어|알려|겹치/;

export function readLeft(raw: RawResults, label: (id: string, name: string) => string): Left {
  const out: Left = { read: 0, red: 0, left: [], have: [] };
  for (const r of raw.responses) {
    if (r.status !== "ok" || !r.response_text?.trim()) continue;
    out.read++;
    if (RED.test(r.response_text)) out.red++;
    const ai = label(r.model_id, raw.models.find((m) => m.model_id === r.model_id)?.name ?? r.model_id);
    for (const text of new Set(sentences(r.response_text))) {
      if (REMAIN.test(text)) out.left.push({ ai, text });
      else if (text.split(/[.!?]\s+/).some((s) => ALREADY.test(s) && /제품|영양제|홍삼/.test(s) && CHECK.test(s))) out.have.push({ ai, text });
    }
  }
  return out;
}
export const leftOfBook = (raws: RawResults[], label: (id: string, name: string) => string) => {
  const raw = raws.find((r) => r.question.slug === PARENTS);
  return raw && readLeft(raw, label);
};

/** 여러 주를 더한 것. 한 주라도 이 셈이 없으면 더하지 않는다 */
export type LeftSum = { weeks: number; since: string; read: number; red: number; left: number; have: (LeftLine & { week: string })[]; asks: number };
export function sumLeft(list: { week: string; left?: Left }[], enough: number): LeftSum | null {
  if (list.length < enough || list.some((w) => !w.left)) return null;
  const answers = (key: "left" | "have") => list.reduce((n, w) => n + new Set(w.left![key].map((l) => l.ai)).size, 0);
  return {
    weeks: list.length,
    since: list[0]!.week,
    read: list.reduce((n, w) => n + w.left!.read, 0),
    red: list.reduce((n, w) => n + w.left!.red, 0),
    left: answers("left"),
    have: list.flatMap((w) => w.left!.have.map((l) => ({ ...l, week: w.week }))),
    asks: answers("have"),
  };
}

/** 첫 화면의 두 줄. 열에 여덟이 안 되거나 남은 양을 말한 답이 있으면 이 말을 하지 않는다 */
export const leftLead = (s: LeftSum | null): string | null =>
  s && s.left === 0 && s.red * 10 >= s.read * 8 ? `AI는 ${s.read}번 중 ${s.red}번 정관장이나 홍삼을 말했지만\n몇 포 남았는지 보라고는 안 했습니다.` : null;
