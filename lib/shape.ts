import { readDose } from "./dose";
import { leftOfBook } from "./left";
import { canon, loose } from "./same";
import { readAll } from "./silence";
import type { Ai, Book, Gift, Occasion, Question, Trails, WeekCount } from "./types";

export type RawResults = {
  question: { slug: string; text: string; status?: string };
  week_start: string;
  models: { model_id: string; name: string; weight: number }[];
  responses: {
    model_id: string;
    status: "ok" | "empty" | "failed";
    response_text?: string | null;
    entities: { id: string; slug: string; name: string; rank: number }[] | null;
    citations: { url: string; domain: string; title: string | null }[] | null;
  }[];
};
/** 순위 같은 칸이 빠지거나 이름이 바뀐 답을 '맨 먼저 말한 곳 없음'으로 세지 않도록, 세는 데 쓰는 칸이 다 있는지 먼저 본다. */
export const sound = (raw: RawResults): boolean =>
  !!raw?.question?.slug && !!raw.question.text && Array.isArray(raw.models) && Array.isArray(raw.responses) &&
  raw.responses.every((r) => !!r.model_id && !!r.status && (r.status !== "ok" || r.entities === null || (Array.isArray(r.entities) && r.entities.every((e) => !!e.id && !!e.slug && !!e.name && Number.isInteger(e.rank) && e.rank > 0))));
export type RawHistory = {
  points: { week_start: string; entity_id: string; model_id: string | null; mentioned: boolean }[];
};

/** 사람들이 부르는 서비스 이름. 모르는 모델은 GenRank.com 이름을 그대로 쓴다. */
const LABELS: [RegExp, string][] = [
  [/^openai\//, "ChatGPT"],
  [/^anthropic\//, "Claude"],
  [/^google\/gemini/, "Gemini"],
  [/google-ai-overview/, "구글 AI 요약"],
  [/google-ai-mode/, "구글 AI 모드"],
  [/naver-ai-overview/, "네이버 AI 브리핑"],
  [/naver-ai-mode/, "네이버 AI 탭"],
];
export const aiLabel = (id: string, name: string) => LABELS.find(([re]) => re.test(id))?.[1] ?? name;

const OCCASION: [RegExp, Occasion][] = [
  [/부모님|어버이날|효도/, "부모님"],
  [/개업/, "개업"],
  [/집들이/, "집들이"],
  [/명절|설날|추석/, "명절"],
  [/아기|어린이|아이|캐릭터|돌잔치/, "아이"],
];
export const occasionOf = (text: string): Occasion => OCCASION.find(([re]) => re.test(text))?.[1] ?? "누구에게나";

export const plain = (name: string) => name.replace(/\s*\(.*?\)/g, "").trim() || name;
export const squash = (s: string) => plain(s).toLowerCase().replace(/[\s·・\-_'’]/g, "");

const ENDS = /(다|요|죠)[.!]?$/;
const JUNK = /강조 표시|https?:|_|[[\]{}]|바로가기|이동합니다|\d{6,}|^[:：,]/;

/** 그 이름으로 시작하는 문장. "후"를 "후기가 많고"에서, "설화"를 "설화수는"에서 찾지 않게 이름 바로 뒤가 토씨거나 낱말의 끝이어야 한다. */
const opening = (name: string) =>
  new RegExp(`^${[...squash(name)].map((c) => c.replace(/[^\p{L}\p{N}]/u, "\\$&")).join("[\\s·・\\-_'’]*")}(?:년|앤코)?\\s*(?:\\([^)]*\\))?(?:은|는|이|가|을|를|의|와|과|도|만|로|으로|에|에서|이나|나|이라|라|처럼|같은)?(?![가-힣a-z\\d])`, "i");

/** AI가 그 이름을 두고 한 말. 답에서 온전한 문장 하나를 그대로 옮긴다. 제목이나 목록 조각뿐이면 없음 */
export function reasonFor(text: string | null | undefined, name: string): string | null {
  if (!text) return null;
  const key = squash(name);
  const ok = (s: string) => s.length >= 14 && s.length <= 120 && ENDS.test(s) && !JUNK.test(s);
  const lines = text.replace(/\*\*|`|^#+\s*/gm, "").split(/\n+/);
  for (const line of lines) {
    // 표에서는 이름이 첫 칸인 줄의 마지막 설명 칸
    const cells = line.split("|").map((c) => c.trim()).filter(Boolean);
    if (cells.length > 1 && squash(cells[0] ?? "") === key) {
      const cell = cells.slice(1).reverse().find(ok);
      if (cell) return cell;
    }
  }
  const sentences = lines
    .filter((l) => !l.includes("|"))
    .flatMap((l) => l.split(/(?<=[다요죠][.!])\s+/))
    .map((s) => s.replace(/^[\s\-•*\d.)]+/, "").trim());
  const start = opening(name);
  const about = sentences.find((s) => ok(s) && start.test(s));
  if (!about) return null;
  // "금전수 — 관리가 쉬워요"처럼 이름표가 앞에 붙은 줄은 이름표를 뗀다. "7:3 비율" 같은 숫자 사이는 이름표가 아니다
  const rest = about.replace(/^[^—:：]{1,50}?\s*(?:—|[:：](?!\d))\s*/, "");
  return ok(rest) ? rest : about;
}

/** 부모님 선물에서 브랜드 이름만 보고는 무슨 물건인지 모르는 갈래. 같은 문장에 그 갈래 하나만 함께 나온 것을 센다. */
const KINDS = ["안마기", "영양제", "홍삼"];
function kindsOf(text: string | null | undefined, name: string): string[] {
  const key = loose(plain(name));
  return (text ?? "")
    .split(/\n+|(?<=[다요죠][.!])\s+/)
    .map((s) => loose(s).replace(/안마의자|마사지건/g, "안마기"))
    .filter((s) => s.includes(key))
    .flatMap((s) => {
      const [kind, ...more] = KINDS.filter((k) => s.includes(k));
      return kind && more.length === 0 && !key.includes(kind) ? [kind] : [];
    });
}

export function toQuestion(raw: RawResults): Question {
  const ais: Ai[] = [];
  const gifts = new Map<string, Gift>();
  const kinds = new Map<string, string[]>();
  const occasion = occasionOf(raw.question.text);
  const silent: string[] = [];
  for (const model of [...raw.models].sort((a, b) => b.weight - a.weight)) {
    const answer = raw.responses.find((r) => r.model_id === model.model_id);
    if (answer?.status !== "ok") continue;
    const label = aiLabel(model.model_id, model.name);
    const entities = answer.entities ?? [];
    if (entities.length === 0) {
      silent.push(label);
      continue;
    }
    ais.push({
      id: model.model_id,
      label,
      sources: (answer.citations ?? [])
        .filter((c) => /^https?:\/\//.test(c.url))
        .slice(0, 4)
        .map((c) => ({ url: c.url, domain: c.domain, title: c.title || c.domain })),
    });
    for (const e of entities) {
      const gift = gifts.get(e.id) ?? { id: e.id, slug: e.slug, name: e.name, said: [] };
      // 한 답에 같은 이름이 두 번 적혔으면 앞선 순위로 본다
      const twice = gift.said.find((s) => s.ai === model.model_id);
      if (twice) twice.rank = Math.min(twice.rank, e.rank);
      else gift.said.push({ ai: model.model_id, rank: e.rank, why: reasonFor(answer.response_text, e.name) });
      if (occasion === "부모님") kinds.set(e.id, [...(kinds.get(e.id) ?? []), ...kindsOf(answer.response_text, e.name)]);
      gifts.set(e.id, gift);
    }
  }
  // 갈래가 엇갈리면 더 자주 함께 나온 쪽만 믿는다
  for (const [id, list] of kinds) if (list.length) gifts.get(id)!.kinds = most(list).items.slice(0, 1);
  return {
    slug: raw.question.slug,
    text: raw.question.text,
    occasion,
    ais,
    silent,
    gifts: [...gifts.values()].sort((a, b) => b.said.length - a.said.length || meanRank(a) - meanRank(b)),
  };
}

const meanRank = (g: Gift) => g.said.reduce((sum, s) => sum + s.rank, 0) / g.said.length;

/** 주마다 AI 몇 개를 쟀는지가 다르다(12월 5일까지 8개, 그 뒤 6개). 그래서 늘 분모와 함께 둔다. 화면에 보이는 주(until)보다 새 기록은 섞지 않는다. */
export function toTrails(raw: RawHistory, until = "9999"): Trails {
  const seen = new Map<string, Map<string, Map<string, boolean>>>();
  for (const p of raw.points) {
    if (!p.model_id || p.week_start > until) continue;
    // 말했는지 적는 칸이 없으면 0곳이 아니라 모르는 것이다
    if (typeof p.mentioned !== "boolean") throw new Error("말했는지 적는 칸이 없음");
    const weeks = seen.get(p.entity_id) ?? new Map<string, Map<string, boolean>>();
    weeks.set(p.week_start, (weeks.get(p.week_start) ?? new Map<string, boolean>()).set(p.model_id, p.mentioned));
    seen.set(p.entity_id, weeks);
  }
  // 그 이름의 줄이 아예 없는 주는 빼고 센다
  return Object.fromEntries(
    [...seen].map(([id, weeks]) => [
      id,
      [...weeks].sort(([a], [b]) => (a < b ? -1 : 1)).map(([week, ais]) => ({ week, said: [...ais.values()].filter(Boolean).length, asked: ais.size })),
    ]),
  );
}

/** 지난 몇 주 가운데 몇 주에 나왔는지. 중간에 기록이 빠진 주가 있으면 "내내"라고 할 수 없어 없음으로 둔다 */
export function spanOf(counts: WeekCount[] | undefined): [seen: number, all: number] | null {
  if (!counts || counts.length < 2 || counts.some((c, i) => i > 0 && Date.parse(c.week) - Date.parse(counts[i - 1]!.week) !== 7 * 86_400_000)) return null;
  return [counts.filter((c) => c.said > 0).length, counts.length];
}

export function toBook(week: string, raws: RawResults[], gaps: string[] = []): Book {
  const questions = raws.map(toQuestion).filter((q) => q.gifts.length > 0);
  // 모두가 같은 이름부터 말하는 질문을 앞에 둔다
  const [early, share] = [(q: Question) => firstBy(head(q)) / q.ais.length, (q: Question) => head(q).said.length / q.ais.length];
  return { week, gaps, talk: readAll(raws, aiLabel), dose: readDose(raws, aiLabel), left: leftOfBook(raws, aiLabel), questions: questions.sort((a, b) => early(b) - early(a) || share(b) - share(a)) };
}

/** 맨 먼저 그 이름을 말한 AI 수 */
export const firstBy = (g: Gift) => g.said.filter((s) => s.rank === 1).length;

/** 선물 하나가 나온 질문 하나 */
export type Hit = { q: Question; gift: Gift };
/** 여러 질문에 나온 선물은 가장 겹치기 쉬운 질문으로 말한다: 맨 먼저 말한 비율, 그다음 말한 비율 */
export const riskier = (a: Hit, b: Hit) =>
  firstBy(b.gift) / b.q.ais.length - firstBy(a.gift) / a.q.ais.length || b.gift.said.length / b.q.ais.length - a.gift.said.length / a.q.ais.length;

/**
 * AI마다 말한 순서대로 세운 선물.
 * GenRank.com 기록에는 1위가 빠진 답이 있다. 그런 답은 무엇을 맨 먼저 말했는지 알 수 없어 빈 줄로 둔다.
 * 중간 순위가 빈 것은 그 브랜드의 물건 이름처럼 따로 적지 않은 말이라, 적힌 이름의 순서를 그대로 쓴다.
 */
export function rows(q: Question): Gift[][] {
  return q.ais.map((a) => {
    const said = q.gifts.flatMap((g) => g.said.filter((s) => s.ai === a.id).map((s) => ({ g, rank: s.rank }))).sort((x, y) => x.rank - y.rank);
    return said[0]?.rank === 1 ? said.map((x) => x.g) : [];
  });
}

/** 가장 여러 번 나온 것. 비긴 것은 모두 담는다. */
export function most<T>(list: T[]): { items: T[]; count: number } {
  const count = new Map<T, number>();
  for (const x of list) count.set(x, (count.get(x) ?? 0) + 1);
  const top = Math.max(0, ...count.values());
  return { items: [...count].filter(([, n]) => n === top).map(([x]) => x), count: top };
}

/** 화면 맨 앞에 세울 선물: 둘 이상이 맨 먼저 말한 것, 없으면 가장 많이 나온 것 */
export function head(q: Question): Gift {
  const first = most(rows(q).flatMap((r) => r.slice(0, 1)));
  return first.count > 1 ? first.items[0]! : q.gifts[0]!;
}
