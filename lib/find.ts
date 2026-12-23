import { canon, KIND_OF, sameLetters, wordsOf } from "./same";
import { firstBy, plain, riskier, spanOf, squash, type Hit as Found } from "./shape";
import type { Book, Trails } from "./types";

/** 이름 찾기에 쓰는 가벼운 목록: 이름, 주소, 수를 센 질문(q), 말한 AI 수, 답한 AI 수, 맨 먼저 말한 AI 수, AI가 함께 말한 갈래, 지난 몇 주 가운데 몇 주에 나왔는지(weeks) */
export type Entry = { name: string; slug: string; q: string; said: number; asked: number; first: number; kinds?: string[]; weeks?: [seen: number, all: number] };
/** 질문 하나. order는 AI마다 말한 순서(이름 목록의 자리 번호)로, 찜 목록 화면이 브라우저에서 같은 셈을 할 때 쓴다. */
export type Topic = { slug: string; text: string; words: string; said: number; asked: number; first: number; order: number[][] };

/** trails: 질문마다 지난 기록. 받아 둔 질문의 이름에만 몇 주 나왔는지 적는다 */
export function toIndex(book: Book, trails: Record<string, Trails | null> = {}): Entry[] {
  const best = new Map<string, Found>();
  const kinds = new Map<string, Set<string>>();
  for (const q of book.questions)
    for (const g of q.gifts) {
      const [have, hit] = [best.get(g.slug), { q, gift: g }];
      if (!have || riskier(have, hit) > 0) best.set(g.slug, hit);
      if (g.kinds) kinds.set(g.slug, new Set([...(kinds.get(g.slug) ?? []), ...g.kinds]));
    }
  const weeks = (q: string, id: string) => spanOf(trails[q]?.[id]);
  return [...best.values()]
    .map(({ q, gift: g }): Entry => ({ ...(weeks(q.slug, g.id) && { weeks: weeks(q.slug, g.id)! }), name: g.name, slug: g.slug, q: q.slug, said: g.said.length, asked: q.ais.length, first: firstBy(g), ...(kinds.has(g.slug) && { kinds: [...kinds.get(g.slug)!] }) }))
    .sort((a, b) => b.said - a.said);
}

/** 적은 말을 낱말마다 거기서부터 끝까지 이은 것: "엄마 줄 설화수" → 엄마줄설화수, 줄설화수, 설화수 */
const tails = (typed: string) => wordsOf(typed).map((_, i, all) => all.slice(i).join(""));
/** 낱말 안에 들었거나 낱말의 처음부터 이어질 때만 들었다고 본다: "알파 카베르네"에는 파카가 없다 */
const holds = (name: string, key: string) => wordsOf(name).some((w) => w.includes(key)) || tails(name).some((t) => t.startsWith(key));

/** 똑같은 이름 0, 그 말로 시작하는 이름, 그 말이 든 이름, 그 이름이 든 말 순서로 찾는다. 9는 아님 */
function rank(e: Entry, typed: string, key: string, parts: string[], raw: string): number {
  const [short, full] = [canon(plain(e.name)), canon(e.name)];
  if (short === key || full === key || squash(e.name) === raw) return 0;
  if (key.length < 2) return short.startsWith(key) ? 2 : 9;
  if (short.length >= 2 && key.startsWith(short)) return 1;
  if (short.startsWith(key) || sameLetters(plain(e.name), typed)) return 2;
  const kind = KIND_OF[key] ?? key;
  if (e.kinds?.includes(kind)) return 3;
  if (holds(e.name, key) || holds(e.name, kind)) return 4;
  return short.length >= 3 && parts.some((p) => p.startsWith(short)) ? 5 : 9;
}

const ranked = (index: Entry[], typed: string, key: string, parts = tails(typed), raw = squash(typed)) =>
  index
    .map((e) => ({ e, r: rank(e, typed, key, parts, raw) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || b.e.said - a.e.said || a.e.name.length - b.e.name.length);

const FOR = /^(친정|시|외)?(엄마|아빠|어머니|아버지|어머님|아버님|부모님|장모님|장인어른|할머니|할아버지)(께|한테|에게)?\s*/;
/** 적은 말, 받는 분을 뗀 말, '선물'까지 뗀 말: 엄마설화수 → 설화수, 막걸리 선물 → 막걸리 */
function wishes(typed: string): string[] {
  const gift = typed.trim().replace(FOR, "");
  return [...new Set([typed, gift, gift.replace(/\s*선물(용|세트)?(\s*추천)?$/, "")])].filter(canon);
}
/** 적은 대로 먼저 찾고, 선물 이름이 안 나오면 하나씩 떼고 다시 찾는다 */
function either<T>(typed: string, look: (t: string) => T[], named: (x: T) => boolean = () => true): T[] {
  let other: T[] = [];
  for (const t of wishes(typed)) {
    const found = look(t);
    if (found.some(named)) return found;
    if (!other.length) other = found;
  }
  return other;
}

export const find = (index: Entry[], typed: string, limit = 6): Entry[] =>
  either(typed, (t) => ranked(index, t, canon(t)).slice(0, limit).map((x) => x.e));

/** 적은 것과 같은 선물로 볼 이름 모두의 자리: 갤럭시는 "삼성 갤럭시 A37"까지, 안마기는 풀리오까지 */
export function alike(index: Entry[], typed: string): Set<number> {
  const at = new Map(index.map((e, i) => [e, i]));
  return new Set(either(typed, (t) => ranked(index, t, canon(t)).filter((x) => x.r < 5)).map((x) => at.get(x.e)!));
}

/** 질문의 갈래 말과 얼마나 맞는지: 똑같으면 0, 그 말로 시작하면 1, 그 갈래로 끝나면 2, 아니면 9 */
const fit = (words: string, key: string) =>
  Math.min(9, ...words.split(" ").map((w) => (w === key ? 0 : key.length > 1 && w.startsWith(key) ? 1 : w.length > 1 && key.endsWith(w) ? 2 : 9)));

/** 이 주의 답을 받지 못한 질문(late: 질문마다 갈래 말)을 적었는지 */
export const isLate = (late: string[], typed: string) => wishes(typed).some((t) => late.some((words) => fit(words, canon(t)) < 9));

/** 와인, 스카프처럼 갈래를 적으면 그 갈래를 물은 질문을 찾는다. 똑같은 말이 있으면 그것만: 핸드크림은 화장품 크림이 아니다. */
export function findTopics(topics: Topic[], typed: string): Topic[] {
  const key = canon(typed);
  if (!key) return [];
  const fits = topics.map((t) => ({ t, r: fit(t.words, key) })).filter((x) => x.r < 9);
  const best = Math.min(...fits.map((x) => x.r));
  return fits.filter((x) => best > 0 || x.r === 0).sort((a, b) => a.r - b.r).slice(0, 2).map((x) => x.t);
}

export type Hit = { kind: "gift"; entry: Entry } | { kind: "topic"; topic: Topic };

/** 이름이 똑같으면 그 선물부터, 아니면 갈래를 물은 질문부터 보여 준다 */
export const search = (index: Entry[], topics: Topic[], typed: string, limit = 7): Hit[] => either(typed, (t) => look(index, topics, t), (h) => h.kind === "gift").slice(0, limit);

function look(index: Entry[], topics: Topic[], typed: string): Hit[] {
  const names = ranked(index, typed, canon(typed));
  const gift = (x: { e: Entry }): Hit => ({ kind: "gift", entry: x.e });
  return [
    ...names.filter((x) => x.r === 0).map(gift),
    ...findTopics(topics, typed).map((topic): Hit => ({ kind: "topic", topic })),
    ...names.filter((x) => x.r > 0).map(gift),
  ];
}
