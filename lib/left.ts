import { PARENTS } from "./questions";
import type { RawResults } from "./shape";
import { sentences } from "./silence";
import { ko } from "./words";

/**
 * 엄마 선물을 물은 답이 홍삼을 말하면서, 지난번 것이 얼마나 남았는지도 말했는지 센다.
 *
 * 1. "부모님 선물로 인기 있는 브랜드 추천해 줘"를 물은 답만 읽는다.
 * 2. 정관장이나 홍삼이 한 번이라도 나온 답을 센다(red).
 * 3. "남았다, 다 드셨다, 떨어졌다, 몇 포"처럼 남은 양을 말한 문장을 넉넉히 고른다(left). 하나라도 걸리면 화면은 0편이라고 쓰지 않는다.
 * 4. "이미 드시는 제품이 있는지 확인하세요"처럼 있는지만 보라는 문장은 따로 모아 화면에 그대로 보여 준다(have).
 * 5. "복용 중인 약이 있으면 확인하세요"처럼 드시는 약을 살피라는 문장도 모은다(meds). 몸에 맞는지는 챙기면서 집에 남았는지는 묻지 않는지를 나란히 보려는 것이다.
 */
export type LeftLine = { ai: string; text: string };
export type Left = { read: number; red: number; left: LeftLine[]; have: LeftLine[]; meds?: LeftLine[] };

const RED = /정관장|홍삼|에브리타임/;
const REMAIN = /남은|남아|남았|남겨|다 ?드[시셨신실]|다 ?먹|다 떨어|떨어[지질졌진]|얼마나 (드|먹|있|남)|비었|비워|몇 ?(포|병|상자)/;
const ALREADY = /(이미|평소)\s(\S+\s){0,3}?(드시|드셨|드렸|복용|쓰[는시고]|사용|가지고|갖고|있[는으어])/;
const MEDS = /(복용|드시는|먹는)( ?중인| ?중이신| ?하시는| ?하는)? ?약(물|이|과|의|을|도|은|에|부터)/;
const CHECK = /이미|확인|여쭤|여쭙|물어|알려|겹치/;

export function readLeft(raw: RawResults, label: (id: string, name: string) => string): Left {
  const out = { read: 0, red: 0, left: [], have: [], meds: [] } as Required<Left>;
  for (const r of raw.responses) {
    if (r.status !== "ok" || !r.response_text?.trim()) continue;
    out.read++;
    if (RED.test(r.response_text)) out.red++;
    const ai = label(r.model_id, raw.models.find((m) => m.model_id === r.model_id)?.name ?? r.model_id);
    for (const text of new Set(sentences(r.response_text))) {
      if (MEDS.test(text)) out.meds.push({ ai, text });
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

/** 여러 주를 더한 것. 한 주라도 이 셈이 없으면 더하지 않는다. cares와 meds: 드시는 약을 살피라고 한 답의 수와 그 문장(세지 않은 주가 있으면 0), asks: 이미 있는지 보라고 한 답의 수, still: 그 가운데 맨 먼저 권한 이름이 정관장이나 홍삼인 답의 수, name: 그 이름이 하나뿐이면 그 이름 */
export type LeftSum = { weeks: number; since: string; read: number; red: number; left: number; have: (LeftLine & { week: string })[]; cares: number; meds: (LeftLine & { week: string })[]; asks: number; still: number; name: string | null };
export function sumLeft(list: { week: string; left?: Left; said?: { ai: string; gift: string }[] }[], enough: number): LeftSum | null {
  if (list.length < enough || list.some((w) => !w.left)) return null;
  const answers = (key: "left" | "have" | "meds") => list.reduce((n, w) => n + new Set((w.left![key] ?? []).map((l) => l.ai)).size, 0);
  const asked = list.every((w) => w.left!.meds);
  const names = list.flatMap((w) => [...new Set(w.left!.have.map((l) => l.ai))].flatMap((ai) => w.said?.find((s) => s.ai === ai && RED.test(s.gift))?.gift ?? []));
  return {
    weeks: list.length,
    since: list[0]!.week,
    read: list.reduce((n, w) => n + w.left!.read, 0),
    red: list.reduce((n, w) => n + w.left!.red, 0),
    left: answers("left"),
    have: list.flatMap((w) => w.left!.have.map((l) => ({ ...l, week: w.week }))),
    cares: asked ? answers("meds") : 0,
    meds: asked ? list.flatMap((w) => w.left!.meds!.map((l) => ({ ...l, week: w.week }))) : [],
    asks: answers("have"),
    still: names.length,
    name: new Set(names).size === 1 ? names[0]! : null,
  };
}

/** 첫 화면의 제목과 두 줄. 열에 여덟이 안 되거나 남은 양을 말한 답이 있으면 이 말을 하지 않는다 */
export const leftSay = (s: LeftSum | null): { title: string; lead: string } | null =>
  s && s.left === 0 && s.red * 10 >= s.read * 8
    ? { title: `AI\u00a0${s.read}번\u00a0중 ${s.red}번이\u00a0홍삼, 남았는지\u00a0보라는\u00a0답은\u00a00번`, lead: "엄마 선물을 물은 답입니다. 지난번 것이\n남았으면 안 사도 되니, 사기 전에 흔들어 보세요." }
    : null;

/** 몸은 챙기고 집에 남은 것은 묻지 않았는지. 남은 양을 말한 답이 있거나, 약을 살피라는 답이 세 편이 안 되면 말하지 않는다 */
export const careLine = (s: LeftSum | null): string | null =>
  s && s.left === 0 && s.cares >= 3 ? `드시는 약을 살피라고 한 답은 ${s.cares}편, 지난번 홍삼이 얼마나 남았는지 보라고 한 답은 0편` : null;

/** 이미 있는지부터 보라고 한 답도 정작 맨 먼저 권한 것은 홍삼이었는지. 절반이 안 되면 말하지 않는다 */
export function stillLine(s: LeftSum | null): string | null {
  if (!s || s.still < 2 || s.still * 2 < s.asks) return null;
  const all = s.still === s.asks;
  return `이미 드시거나 쓰는 것부터 보라고 한 ${ko(s.asks)} 편도, ${all ? "" : `그 가운데 ${ko(s.still)} 편은 `}맨 먼저 권한 이름이 ${all ? "모두 " : ""}${s.name ?? "정관장이나 홍삼"}`;
}
