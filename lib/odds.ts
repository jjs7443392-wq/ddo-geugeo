import type { Entry, Topic } from "./find";
import { sameGift } from "./plan";
import { TOPIC_WORDS } from "./questions";
import { canon, sameBrand, wordsOf } from "./same";
import { firstBy, head, most, plain, riskier, rows, type Hit } from "./shape";
import type { Book, Gift, Question } from "./types";

/** AI마다 맨 먼저 말한 이름. 기록에 맨 먼저가 없는 답은 빠진다. */
export const firsts = (q: Question) => rows(q).flatMap((r) => r.slice(0, 1));

/** 이름마다 브랜드: 함께 나온 이름 가운데 이 이름의 앞부분과 똑같은 가장 짧은 이름의 자리. "탬버린즈 핸드크림 000"은 "탬버린즈" */
function brandOf(names: string[]): number[] {
  const size = names.map((n) => canon(plain(n)).length);
  const short = names.map((_, i) => i).sort((a, b) => size[a]! - size[b]!);
  return names.map((n, i) => short.find((s) => sameGift(names[s]!, n)) ?? i);
}

const known = new WeakMap<Question, Map<string, Gift>>();
function brands(q: Question): Map<string, Gift> {
  const have = known.get(q);
  if (have) return have;
  const at = brandOf(q.gifts.map((g) => g.name));
  const out = new Map(q.gifts.map((g, i) => [g.id, q.gifts[at[i]!]!]));
  known.set(q, out);
  return out;
}

/** AI마다 맨 먼저 말한 이름의 브랜드. "정관장 홍삼 제품"은 "정관장" */
export const firstBrands = (q: Question) => firsts(q).map((g) => plain(brands(q).get(g.id)!.name));

/** AI마다 맨 먼저 권한 것. 같은 브랜드를 둘 이상이 권했으면 모두 그 브랜드로 적는다. said: 그 답에 적힌 이름 그대로 */
export function leads(q: Question) {
  const all = rows(q).flatMap((r, i) => (r[0] ? [{ ai: q.ais[i]!, said: r[0], brand: brands(q).get(r[0].id)! }] : []));
  return all.map(({ ai, said, brand }) => ({ ai, said, gift: all.filter((o) => o.brand === brand).length > 1 ? brand : said }));
}
/** 맨 먼저 말한 이름은 다 다른데 브랜드가 겹친 것과, 그 브랜드를 권한 자리들. "삼성 갤럭시 A37"과 "갤럭시 A18 LTE"는 갤럭시 */
export function brandAhead(q: Question): { name: string; at: number[] } | null {
  if (firstBy(head(q)) > 1) return null;
  const names = firstBrands(q);
  const [own] = names.map((name) => ({ name, at: names.flatMap((o, i) => (o === name ? [i] : [])) })).sort((a, b) => b.at.length - a.at.length);
  return own && own.at.length > 1 ? own : sameBrand(firsts(q).map((g) => plain(g.name)));
}
/** 장롱 문을 막는 상자 수: 맨 먼저 권한 것이 겹친 AI 수 */
export const blocking = (q: Question) => Math.max(firstBy(head(q)), brandAhead(q)?.at.length ?? 0);

/** 같은 질문에 나온, 브랜드가 같은 다른 이름들 */
export const siblings = (q: Question, gift: Gift) => q.gifts.filter((g) => g.id !== gift.id && brands(q).get(g.id) === brands(q).get(gift.id));

/** 그 선물을 한 사람이 맡고 나면, 남은 이름 가운데 AI들이 맨 앞에 둔 것. 비기면 모두. 브랜드가 같은 이름은 함께 뺀다. */
export function after(q: Question, taken: Gift) {
  const out = new Set([taken, ...siblings(q, taken)].map((g) => g.id));
  return most(rows(q).flatMap((r) => r.filter((g) => !out.has(g.id)).slice(0, 1)));
}

/** 브랜드가 같은 이름 가운데 다른 AI가 말한 것. 가장 겹치기 쉬운 것 하나. "정관장 에브리타임"은 한 곳만 말했어도 정관장은 모두가 말했을 수 있다. */
export function kin(q: Question, gift: Gift): Gift | null {
  const mine = new Set(gift.said.map((s) => s.ai));
  const others = siblings(q, gift).filter((g) => g.said.some((s) => !mine.has(s.ai)));
  return others.sort((a, b) => firstBy(b) - firstBy(a) || b.said.length - a.said.length)[0] ?? null;
}

const firstWord = (g: Gift) => wordsOf(plain(g.name))[0];
/**
 * 첫 낱말이 같은 이름을 말한 다른 AI 수와, 그 가운데 가장 많이 나온 이름.
 * "록시땅"이라고만 적힌 이름이 없으면 브랜드로 묶지 못하므로, 한 곳만 말했다고 하기 전에 이것도 본다.
 */
export function sameStart(q: Question, gift: Gift): { count: number; top: Gift } | null {
  const mine = new Set(gift.said.map((s) => s.ai));
  const others = q.gifts.filter((g) => g.id !== gift.id && firstWord(g) === firstWord(gift) && g.said.some((s) => !mine.has(s.ai)));
  const ais = new Set(others.flatMap((g) => g.said.map((s) => s.ai)).filter((a) => !mine.has(a)));
  const top = others.sort((a, b) => b.said.length - a.said.length)[0];
  return top ? { count: ais.size, top } : null;
}

/** 이름으로도 브랜드로도 첫 낱말로도 AI 한 곳만 말한 선물 */
export const alone = (q: Question, gift: Gift) => gift.said.length === 1 && !kin(q, gift) && !sameStart(q, gift);

/** hit: 적힌 이름이 똑같이 겹친 경우, near: 거기에 이름은 달라도 브랜드가 겹친 경우까지 더한 것 */
export type Case = { n: number; all: number; hit: number; near: number };

/** 형제 n명이 서로 다른 AI에게 물어 맨 먼저 들은 걸 그대로 사는 경우를 다 세고, 둘 이상이 같은 걸 사는 경우를 센다. */
export function cases(q: Question, n: number): Case {
  const [first, brand, wide] = [firsts(q), brands(q), brandAhead(q)];
  const names = first.map((g) => g.id);
  const kin = first.map((g, i) => (wide?.at.includes(i) ? wide.name : brand.get(g.id)!.id));
  const out = { n, all: 0, hit: 0, near: 0 };
  const pick = (from: number, chosen: number[]) => {
    if (chosen.length === n) {
      const twice = (keys: string[]) => new Set(chosen.map((i) => keys[i])).size < n;
      out.all++;
      if (twice(names)) out.hit++;
      if (twice(kin)) out.near++;
      return;
    }
    for (let i = from; i < first.length; i++) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);
  return out;
}

/** 맨 먼저 말한 이름 가운데, 적힌 이름은 다른데 브랜드가 겹치는 브랜드들 */
export function nearBrands(q: Question): string[] {
  const brand = brands(q);
  const goods = new Map<Gift, Set<string>>();
  for (const g of firsts(q)) goods.set(brand.get(g.id)!, (goods.get(brand.get(g.id)!) ?? new Set()).add(g.id));
  const wide = brandAhead(q);
  return [...new Set([...(wide ? [wide.name] : []), ...[...goods].filter(([, ids]) => ids.size > 1).map(([b]) => plain(b.name))])];
}

/** 찾기 칸에 적으면 그 질문으로 이어 줄 말 */
export const wordsOfTopic = (slug: string) => (TOPIC_WORDS[slug] ?? "").split(" ").map(canon).join(" ");

export function toTopics(book: Book, names: Entry[]): Topic[] {
  const at = new Map(names.map((e, i) => [e.slug, i]));
  return book.questions.map((q) => {
    const top = head(q);
    return {
      slug: q.slug,
      text: q.text,
      words: wordsOfTopic(q.slug),
      said: top.said.length,
      asked: q.ais.length,
      first: firstBy(top),
      order: rows(q).map((r) => r.flatMap((g) => at.get(g.slug) ?? [])),
    };
  });
}

/** 찜한 것과 브랜드가 같은 이름을 빼고 나면 다음에 겹치기 쉬운 이름. 찜한 것이 나온 질문을 모두 보고 가장 많은 AI가 맨 앞에 둔 이름을 고른다. */
export function nextClash(names: Entry[], topics: Topic[], claimed: string[]): { entries: Entry[]; count: number; asked: number; topic: Topic } | null {
  const taken = new Set(names.flatMap((e, i) => (claimed.some((c) => sameGift(e.name, c)) ? [i] : [])));
  const found = topics
    .filter((t) => t.order.some((r) => r.some((i) => taken.has(i))))
    .map((topic) => {
      const here = [...new Set(topic.order.flat())];
      const at = brandOf(here.map((i) => names[i]!.name));
      const gone = new Set(at.filter((_, k) => taken.has(here[k]!)));
      const out = new Set(here.filter((i, k) => taken.has(i) || gone.has(at[k]!)));
      return { topic, best: most(topic.order.flatMap((r) => r.filter((i) => !out.has(i)).slice(0, 1))) };
    })
    .sort((a, b) => b.best.count - a.best.count)[0];
  if (!found || found.best.count < 2) return null;
  return { entries: found.best.items.map((i) => names[i]!), count: found.best.count, asked: found.topic.order.filter((r) => r.length).length, topic: found.topic };
}

/** 겹치기 쉬운 순서: 맨 먼저 말한 AI가 많은 것, 그다음 말한 AI가 많은 것 */
export const shared = (q: Question) =>
  q.gifts.filter((g) => g.said.length > 1).sort((a, b) => firstBy(b) - firstBy(a) || b.said.length - a.said.length);

/** 맨 먼저 말한 이름이 기록에 없어 셈에서 뺀 AI */
export const unsure = (q: Question) => rows(q).flatMap((r, i) => (r.length ? [] : [q.ais[i]!.label]));

/** 화면에 보일 형제 수: 셀 경우가 둘은 넘어야 보여 줄 값이 있다 */
export const caseList = (q: Question) => [2, 3, 4].map((n) => cases(q, n)).filter((c) => c.all > 1);

/** 그 선물이 나온 질문들. 가장 겹치기 쉬운 질문이 앞에 온다. */
export const hitsOf = (book: Book, slug: string) =>
  book.questions
    .flatMap((q): Hit[] => q.gifts.filter((g) => g.slug === slug).map((gift) => ({ q, gift })))
    .sort(riskier);
