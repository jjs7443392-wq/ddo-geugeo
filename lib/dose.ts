import { HEALTH, PARENTS } from "./questions";
import type { RawResults } from "./shape";
import { sentences } from "./silence";

/**
 * 부모님 선물과 건강 선물을 물은 AI 답에서, 홍삼 한 상자가 몇 포이고 며칠 치라고 적었는지 찾는다.
 *
 * 1. 두 질문의 답만 읽는다. 홍삼 성분이 든 화장품이나 술을 권한 답은 세지 않으려는 것이다.
 * 2. 그 가운데 정관장이나 홍삼이 나온 답을 고르고, 홍삼을 두고 한 문장만 본다. 유산균이나 다른 환을 두고 한 말은 뺀다.
 * 3. "30포"처럼 상자의 크기를 적었으면 packs에 담는다. 달력은 그 가운데 가장 작은 상자로 센다.
 * 4. "30일분", "한 달 치"처럼 며칠 치인지 적었으면 days, "하루 한 포"처럼 하루 양만 적었으면 daily.
 * 5. 기간과 먹는 말이 함께 있는데 규칙이 가르지 못하면 unsure. 하나라도 있으면 화면은 0편이라고 쓰지 않는다.
 */
export type DoseKind = "days" | "daily" | "unsure";
export type DoseLine = { slug: string; ai: string; text: string; kind: DoseKind };
/** 답에 나온 홍삼 한 상자의 포 수와 그 문장. week: 이번 주 답이 아니면 그 답의 주 */
export type Pack = { count: number; slug: string; ai: string; text: string; week?: string };
/** read: 두 질문에서 읽은 답, answers: 그 가운데 정관장이나 홍삼이 나온 답 */
export type Dose = { read: number; answers: number; lines: DoseLine[]; packs: Pack[] };

const ASKED: readonly string[] = [PARENTS, HEALTH];
const RED = /정관장|홍삼|에브리타임/;
/** 홍삼이 아닌 먹을 것. 이 이름이 나오면 홍삼 이야기가 끝난 것으로 본다 */
const OTHER = /유산균|프로바이오틱스|비타민|오메가|루테인|영양제|콜라겐|칼슘|밀크씨슬|프로폴리스|관절|침향|(?<![순교전])환(?=[은는이가을를도과와,.\s]|$)/;
const EATS = "먹|드[시실세셔신십]|마시|마셔|섭취|복용|챙겨|챙기";
const EAT = new RegExp(EATS);
/** 두 번째 낱말부터가 양을 재는 말이다. "하루치 비타민"은 하루 양이라 며칠 치가 아니다 */
const SPAN = "(?:[2-9]|\\d{2,3})\\s*일|\\d+\\s*(?:주일?|개월|달)|(?:한|두|세|석|넉|네|반)\\s*달|보름|일주일|열흘|며칠|몇\\s*달";
const DAYS = new RegExp(`(?:${SPAN})\\s*(?:치|분(?![가-힣]*(?:께|들|이서))|분량|(?:동안|간)\\s*(?:\\S+\\s){0,2}(?:${EATS}))`);
const DAILY = /(?:하루|1일|매일)에?\s*(?:한|두|세|\d+)\s*(?:번|회|포|병|알|정|스푼|숟가락|환|스틱|캡슐|잔|개)/;
const LONG = new RegExp(`(?<![가-힣\\d])(?:${SPAN})`);
const PACK = /(?<!\d)(\d{2,3})\s*포(?!인트|장|함|근|항)/;

export function doseOf(s: string): DoseKind | null {
  if (DAYS.test(s)) return RED.test(s) || /상자|박스|세트|스틱|\d포/.test(s) ? "days" : "unsure";
  if (DAILY.test(s)) return "daily";
  return LONG.test(s) && EAT.test(s) ? "unsure" : null;
}

/** 상자의 크기로 볼 수 있는 수인지. 주소에 담긴 수도 이것으로 거른다 */
export const isPack = (n: number) => n >= 10 && n <= 200 && n % 5 === 0;

export function readDose(raws: RawResults[], label: (id: string, name: string) => string): Dose {
  const out: Dose = { read: 0, answers: 0, lines: [], packs: [] };
  for (const raw of raws.filter((r) => ASKED.includes(r.question.slug)))
    for (const r of raw.responses) {
      if (r.status !== "ok" || !r.response_text?.trim()) continue;
      out.read++;
      if (!RED.test(r.response_text)) continue;
      out.answers++;
      const at = { slug: raw.question.slug, ai: label(r.model_id, raw.models.find((m) => m.model_id === r.model_id)?.name ?? r.model_id) };
      /** 지금 읽는 문장이 홍삼 이야기인지. 이름을 다시 대지 않은 다음 문장까지 이어진다 */
      let red = false;
      for (const text of new Set(sentences(r.response_text))) {
        red = RED.test(text) || (red && !OTHER.test(text));
        if (!red) continue;
        const short = text.length > 220 ? `${text.slice(0, 220).trimEnd()}…` : text;
        const kind = doseOf(text);
        if (kind) out.lines.push({ ...at, text: short, kind });
        const count = Number(text.match(PACK)?.[1]);
        if (isPack(count)) out.packs.push({ ...at, text: short, count });
      }
    }
  return out;
}

/** 그 말을 한 답의 수. 한 답에 두 번 나와도 한 편이다 */
export const dosesOf = (d: Dose, kind: DoseKind) => new Set(d.lines.filter((l) => l.kind === kind).map((l) => `${l.slug} ${l.ai}`)).size;

/** 답에 나온 상자의 크기와 그렇게 말한 AI. 작은 것부터 */
export const packsSaid = (d: Dose | null | undefined) =>
  [...new Set(d?.packs.map((p) => p.count))].sort((a, b) => a - b).map((count) => ({ count, ais: [...new Set(d!.packs.filter((p) => p.count === count).map((p) => p.ai))] }));
/** 답에 상자의 크기가 없는 주에 쓰는 수. 제조사 상품에 적힌 포 수다 */
export const MAKER_PACK = 30;
/** 달력이 처음에 세는 상자: 답에 나온 것 가운데 가장 작은 것 */
export const packOf = (d: Dose | null | undefined) => packsSaid(d)[0]?.count ?? MAKER_PACK;

/** 상자의 크기를 어디서 가져왔는지: "이번 주 AI 답에 나온 상자는 30포(Claude)와 50포(ChatGPT)입니다. 적은 쪽으로, 하루 한 포씩 세었습니다." */
export function packLine(d: Dose, pack: number): string {
  const said = packsSaid(d);
  const list = said.map((p) => `${p.count}포(${p.ais.join(", ")})`);
  if (!list.length) return `이번 주 AI 답에는 한 상자가 몇 포인지 나오지 않았습니다. ${pack === MAKER_PACK ? "제조사 상품에 적힌 " : ""}${pack}포로, 하루 한 포씩 세었습니다.`;
  const how = pack !== said[0]!.count ? `${pack}포로, ` : list.length > 1 ? "적은 쪽으로, " : "";
  return `이번 주 AI 답에 나온 상자는 ${list.length > 1 ? `${list.slice(0, -1).join(", ")}와 ${list.at(-1)}` : list[0]}입니다. ${how}하루 한 포씩 세었습니다.`;
}
