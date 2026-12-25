import { after, leads } from "./odds";
import { clashing } from "./plan";
import { ASK } from "./questions";
import { sameBrand } from "./same";
import { plain } from "./shape";
import { answersOf } from "./silence";
import type { Book, Question } from "./types";
import type { Mood } from "./verdict";
import { josa, ko, withKind, type Next } from "./words";

/** AI 한 곳이 맨 먼저 권한 선물. why는 그 답에서 그대로 옮긴 한 문장 */
export type Heard = { ai: string; gift: string; slug: string; why: string | null };
/** 남매가 AI에게 물어보는 것 하나. asked: 답한 AI 수, next: 그 선물을 한 사람이 맡으면 그다음 앞에 오는 이름, quiet: 이 질문의 답에 '다른 식구도 살 수 있다'는 말이 없었는지 */
export type Round = { q: string; ask: string; text: string; asked: number; heard: Heard[]; next: Record<string, Next>; quiet: boolean };
export type Hand = Heard & { who: string };

export const COUNT: Record<number, string> = { 1: "한 사람", 2: "둘", 3: "셋", 4: "넷" };
/** 식구 누가 봐도 같은 사람인 이름. 찜 목록에 그대로 적힌다 */
export const WHO: Record<number, string[]> = { 2: ["첫째", "둘째"], 3: ["첫째", "둘째", "셋째"], 4: ["첫째", "둘째", "셋째", "막내"] };

/** 부모님 선물을 물은 질문마다, AI가 실제로 맨 먼저 권한 이름. 맨 먼저가 기록에 없는 답은 뺀다. */
export function roundsOf(book: Book): Round[] {
  const order = Object.keys(ASK);
  return book.questions
    .filter((q) => ASK[q.slug])
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug))
    .map((q) => ({ q: q.slug, ask: ASK[q.slug]!, text: q.text, asked: q.ais.length + q.silent.length, heard: heardIn(q), next: nextIn(q), quiet: !!book.talk && answersOf({ ...book.talk, lines: book.talk.lines.filter((l) => l.slug === q.slug) }, "people", "unsure") === 0 }))
    .filter((r) => r.heard.length > 1);
}
/** 한 질문에서 AI마다 맨 먼저 들은 것 */
export const heardIn = (q: Question): Heard[] =>
  leads(q).map(({ ai, said, gift }) => ({ ai: ai.label, gift: plain(gift.name), slug: gift.slug, why: said.said.find((s) => s.ai === ai.id)?.why ?? null }));
function nextIn(q: Question): Record<string, Next> {
  const first = new Set(leads(q).map((x) => x.gift));
  return Object.fromEntries([...first].flatMap((g) => {
    const then = after(q, g);
    return then.count > 1 ? [[g.slug, { names: then.items.slice(0, 3).map((x) => withKind(plain(x.name), x.kinds)), count: then.count }]] : [];
  }));
}

/** 누를 수 있는 남매 수: 서로 다른 AI에게 물을 답이 그만큼 있을 때만 */
export const sizes = (rounds: Round[]) => [2, 3, 4].filter((n) => (rounds[0]?.heard.length ?? 0) >= n);
/** 그 수로 이어 물어볼 수 있는 다음 질문 */
export function nextRound(rounds: Round[], now: number, n: number): number {
  for (let k = 1; k <= rounds.length; k++) if (rounds[(now + k) % rounds.length]!.heard.length >= n) return (now + k) % rounds.length;
  return now;
}

/** 남매 n명이 서로 다른 AI에게 묻는다. 누가 어디에 묻는지만 섞고, 받은 선물은 그 AI의 실제 답이다. */
export function deal(round: Round, n: number, random = Math.random): Hand[] {
  const left = [...round.heard];
  return WHO[n]!.map((who) => ({ who, ...left.splice(Math.floor(random() * left.length), 1)[0]! }));
}

/** 첫 추천을 아는 AI가 이만큼은 되어야 겹치는지 한 줄로 말한다 */
export const KNOWN = 4;

/** 이 질문에 AI들이 맨 먼저 한 말을 한 줄로. label은 상자에 적을 이름, 저마다 다르면 null */
export function gist({ asked, heard }: Round): { line: string; label: string | null } {
  const gifts = heard.map((h) => h.gift);
  const [top] = [...new Set(heard.map((h) => h.slug))].map((s) => heard.filter((h) => h.slug === s)).sort((a, b) => b.length - a.length);
  const who = heard.length < asked ? `첫 추천을 아는 ${ko(heard.length)} 곳` : `${ko(asked)} 곳`;
  if (top && top.length === heard.length) return { line: `${who} 모두 ${top[0]!.gift}부터`, label: top[0]!.gift };
  if (top && top.length > 1) return { line: `${who} 가운데 ${ko(top.length)} 곳이 ${top[0]!.gift}부터`, label: top[0]!.gift };
  const brand = sameBrand(gifts);
  return brand ? { line: `이름은 달라도 ${ko(brand.at.length)} 곳이 ${brand.name}`, label: brand.name } : { line: `${josa(who, "이", "가")} 다\u00a0다릅니다`, label: null };
}

/** 상자에 이름이 적힌 줄에서 쓰는 더 짧은 말: "여섯 곳 모두" */
export function brief({ heard }: Round): string {
  const [n, most] = [ko(heard.length), Math.max(...heard.map((h) => heard.filter((o) => o.slug === h.slug).length))];
  if (most > 1) return most === heard.length ? `${n} 곳 모두` : `${n} 곳 가운데 ${ko(most)} 곳`;
  const brand = sameBrand(heard.map((h) => h.gift));
  return brand ? `이름은 달라도 ${ko(brand.at.length)}\u00a0곳` : `${n} 곳이 다\u00a0다름`;
}

/** "AI 여섯 곳이 모두 정관장부터 권합니다." 같은 이름을 맨 먼저 권한 곳이 둘이 안 되면 없음 */
export function ahead({ asked, heard }: Round): string | null {
  const [same = []] = heard.map((h) => heard.filter((o) => o.slug === h.slug)).sort((a, b) => b.length - a.length);
  return same.length < 2 ? null : `${same.length === asked ? `AI ${ko(asked)} 곳이 모두` : `AI ${ko(asked)} 곳 가운데 ${ko(same.length)} 곳이`} ${same[0]!.gift}부터 권합니다.`;
}

/** 첫 화면에서 맨 먼저 하는 말. 형도 누나도 들었을 수 있다는 말까지 */
export function opening(round: Round): string {
  const [ask, how] = [round.ask, ahead(round)];
  if (!how) return `${josa(ask, "을", "를")} 물으면 AI마다 맨 먼저 권하는 게 다릅니다. 그래도 말해 두지 않으면 겹칠 수 있습니다.`;
  return `${josa(ask, "을", "를")} 물으면 ${how} 형도 누나도 물었다면 같은 이름을 들었을 수 있습니다.`;
}

/** 엄마가 장롱을 보고 하는 말. door: 문을 닫아 보기 전, all: 모두 같음, some: 몇이 같음, none: 다 다름, mine: 찜해서 알림, again: 작년에 드린 것과 같음. 말풍선이 좁아 붙여 읽을 말은 붙여 둔다 */
export const MOM = { door: "문\u00a0좀 닫아\u00a0줄래?", all: "또\u00a0그거니?", some: "이건\u00a0아까 받았는데", none: "어머, 다\u00a0다르네", mine: "올해는 하나만\u00a0오겠네", again: "작년에도 받았는데" } as const;

/** 누르기 전의 장롱: AI마다 맨 먼저 권한 이름을 상자 하나씩 그대로 쌓는다. same: 여럿이 같은 이름이거나 같은 브랜드인 상자 */
export type Piled = { ai: string; label: string; same: boolean };
export function piled({ heard }: Pick<Round, "heard">): { boxes: Piled[]; mood: Mood; says: string } {
  const count = (h: Heard) => heard.filter((o) => o.slug === h.slug).length;
  const brand = heard.some((h) => count(h) > 1) ? null : sameBrand(heard.map((h) => h.gift));
  const boxes = heard.map((h, i) => {
    const same = brand ? brand.at.includes(i) : count(h) > 1;
    return { ai: h.ai, label: brand && same ? brand.name : h.gift, same };
  });
  const most = Math.max(brand?.at.length ?? 0, ...heard.map(count));
  return { boxes, mood: most === heard.length ? "blank" : most > 1 ? "side" : "smile", says: most === heard.length ? MOM.all : most > 1 ? MOM.some : MOM.none };
}

/** 찜한 목록을 보고 하는 말. 하나뿐이면 말하지 않는다 */
export function momSays(gifts: string[]): string | undefined {
  if (gifts.length < 2) return;
  const same = gifts.filter((g, i) => gifts.some((o, k) => k !== i && clashing(o, g))).length;
  return same === gifts.length ? MOM.all : same ? MOM.some : MOM.none;
}

/** same은 같은 선물이나 같은 브랜드를 든 사람들, brand는 이름은 달라도 같은 브랜드일 때 그 이름, says는 엄마가 하는 말 */
export type Tale = { title: string; lead: string; mood: Mood; same: string[]; brand?: string; says: string };
/** 들고 온 상자를 보고 하는 말 */
export function tell(hands: Hand[], round: Round): Tale {
  const by = new Map<string, Hand[]>();
  for (const h of hands) by.set(h.slug, [...(by.get(h.slug) ?? []), h]);
  const [most, ...rest] = [...by.values()].sort((a, b) => b.length - a.length);
  const all = COUNT[hands.length]!;
  const same = [...by.values()].filter((g) => g.length > 1).flat().map((h) => h.who);
  const silence = round.quiet ? " 다른 식구도 같은 걸 살 수 있다고 알려 준 AI는 없었습니다." : "";
  const brand = !most || most.length < 2 ? sameBrand(hands.map((h) => h.gift)) : null;
  if (brand) {
    const every = brand.at.length === hands.length;
    return {
      title: `이름은 달라도 ${every ? `${all}\u00a0다` : `${all}\u00a0중\u00a0${josa(COUNT[brand.at.length]!, "이", "가")}`} ${brand.name}입니다`,
      lead: `${josa(round.ask, "을", "를")} 물으면 AI마다 맨 먼저 권하는 이름은 달랐지만 브랜드가 겹쳤습니다. 누가 살지 먼저 정해 두세요.`,
      mood: every ? "blank" : "side",
      same: brand.at.map((i) => hands[i]!.who),
      brand: brand.name,
      says: every ? MOM.all : MOM.some,
    };
  }
  if (!most || most.length < 2) return { title: `이번에는 ${josa(all, "이", "가")} 다 다릅니다`, lead: `${josa(round.ask, "을", "를")} 물으면 AI마다 맨 먼저 권하는 게 달랐습니다. 그래도 서로 말해 두어야 안 겹칩니다.`, mood: "smile", same, says: MOM.none };
  const gift = josa(most[0]!.gift, "을", "를");
  if (most.length === hands.length) return { title: `${all} 다 ${gift} 사 왔습니다`, lead: `저마다 AI가 맨 먼저 권한 걸 샀습니다.${silence}`, mood: "blank", same, says: MOM.all };
  const second = rest.find((g) => g.length > 1);
  return {
    title: second ? `둘은 ${most[0]!.gift}, 둘은 ${josa(second[0]!.gift, "을", "를")} 사 왔습니다` : `${all} 가운데 ${josa(COUNT[most.length]!, "이", "가")} ${gift} 사 왔습니다`,
    lead: `저마다 AI가 맨 먼저 권한 걸 샀습니다.${silence}`,
    mood: "side",
    same,
    says: MOM.some,
  };
}
