import { lastDay, today, type When } from "./dates";
import { canon, sameLetters } from "./same";
import { plain } from "./shape";
import type { Occasion } from "./types";

/** 하나씩 고친 때를 적어 두는 줄. 지운 것도 표시만 남겨, 옛 주소와 합쳐도 되살아나지 않게 한다. */
type Mark = { id: string; at: number; off?: boolean };
/** 식구 한 사람이 찜한 선물. since는 처음 찜한 때로, 뺐다가 되돌려도 먼저 찜한 순서가 바뀌지 않게 따로 적는다. */
export type Claim = Mark & { who: string; gift: string; since?: number };
/** 지난번에 드린 선물 */
export type Past = Mark & { year: number; who: string; gift: string };
/**
 * at은 받는 분을, whenAt은 날짜를 고친 때. 찜과 따로 적어야 남의 찜과 합칠 때 날짜가 사라지지 않는다.
 * was: 저마다 따로 만들었다가 이 목록에 합친 목록의 번호. 단톡방에 남은 옛 주소도 이 목록으로 알아본다.
 */
export type Plan = { id: string; to: string; at: number; when: When | null; whenAt: number; claims: Claim[]; past: Past[]; was?: string[] };

export const MAX_CLAIMS = 12;
/** 주소가 너무 길어지지 않게 담는 줄 수 */
const MAX_ROWS = 120;
/** 선물 이름 길이. GenRank.com 기록에는 쉰 글자가 넘는 이름도 있다. */
export const TEXT = 80;

/** 고친 때. 시계가 빠른 휴대폰에서 적은 줄도 고칠 수 있게, 적힌 때보다는 늘 뒤로 한다. */
export const nextAt = (before: number) => Math.max(Date.now(), before + 1);

export const newId = () => Math.random().toString(36).slice(2, 8);
export const newPlan = (to = "엄마", at = Date.now()): Plan => ({ id: newId(), to, at, when: null, whenAt: 0, claims: [], past: [] });

/** 부모님 선물이 아닌 것은 엄마 목록에 섞이지 않게 받는 쪽을 따로 둔다 */
const APART: Partial<Record<Occasion, string>> = { 개업: "개업하는 집", 집들이: "집들이하는 집", 아이: "아이" };
const apart = (plan: Plan) => Object.values(APART).includes(plan.to);
/** 한 번 가는 집에는 해마다 돌아오는 날이 없다 */
export const isVisit = (to: string) => to.endsWith("하는 집");
/** 받는 분을 한 번 가는 집으로 바꾸면 적어 둔 날은 남겨 두되 쓰지 않는다 */
export const whenOf = (p: Pick<Plan, "to" | "when">) => (isVisit(p.to) ? null : p.when);
export const RECEIVERS = ["엄마", "아빠", "부모님", "장모님", "장인어른", "시어머니", "시아버지", "할머니", "할아버지", ...Object.values(APART)];
/** 날짜든 선물이든 적은 것이 있는 목록 */
export const used = (p: Plan) => !!p.when || p.claims.some((c) => !c.off) || p.past.some((x) => !x.off);
/** 아무것도 적은 적이 없는 목록. 지운 표시만 남은 목록은 옛 주소가 되살리지 않게 지켜야 하므로 여기에 들지 않는다. */
export const blank = (p: Plan) => !p.whenAt && !p.claims.length && !p.past.length;

/**
 * 그 선물을 넣을 목록. 지금 목록이 맞으면 그대로, 아니면 맞는 목록 가운데 가장 최근 것, 없으면 새로.
 * 다른 분이나 다른 집의 목록일 수 있으면 sure가 거짓이고, 그때는 넣기 전에 누구 것인지 묻는다.
 */
export function placeFor(occasion: Occasion, now: Plan, plans: Plan[]): { plan: Plan; sure: boolean } {
  const to = APART[occasion];
  const anyone = occasion === "누구에게나";
  const kin = (p: Plan) => anyone || (to ? p.to === to : !apart(p));
  // 명절 선물은 생신이나 어버이날 목록에 그냥 넣지 않는다
  const fits = (p: Plan) => kin(p) && !(occasion === "명절" && p.when && p.when.kind !== "seol" && p.when.kind !== "chuseok");
  const near = [now, ...plans.filter((p) => p.id !== now.id)].filter((p) => used(p) && kin(p));
  const plan = fits(now) ? now : (near.find(fits) ?? newPlan(to));
  const only = near.length === 1 && near[0]!.id === plan.id;
  return { plan, sure: near.length === 0 || (only && !isVisit(plan.to) && !(anyone && apart(plan))) };
}

/** 처음 찜한 때 */
export const began = (c: Mark & { since?: number }) => Math.min(c.since ?? c.at, c.at);
const early = (a: Mark, b: Mark) => began(a) - began(b) || (a.id < b.id ? -1 : 1);
export const live = (plan: Plan) => plan.claims.filter((c) => !c.off).sort(early);
export const given = (plan: Plan) => plan.past.filter((p) => !p.off).sort((a, b) => b.year - a.year || early(a, b));

/** "정관장"과 "정관장 홍삼정", "구찌"와 "Gucci"는 같은 선물로 본다. */
export function sameGift(a: string, b: string): boolean {
  const [p, q] = [plain(a), plain(b)];
  const [x, y] = [canon(p), canon(q)];
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) >= 2 && (x.startsWith(y) || y.startsWith(x))) || sameLetters(p, q);
}

/** 정관장이거나 이름에 홍삼이 든 것. 홍삼정과는 과자다 */
const ginseng = (gift: string) => canon(plain(gift)).startsWith("정관장") || /홍삼(?!정과)/.test(gift);
/** 식구끼리 겹치는 선물. "정관장"과 "홍삼정"처럼 이름이 달라도 받는 분께는 둘 다 홍삼이다. AI 답을 셀 때는 쓰지 않는다. */
export const clashing = (a: string, b: string) => sameGift(a, b) || (ginseng(a) && ginseng(b));

/** 이 찜보다 먼저 같은 선물을 찜한 사람 */
export const takenBy = (plan: Plan, claim: Claim) =>
  live(plan).find((c) => c.id !== claim.id && early(c, claim) < 0 && clashing(c.gift, claim.gift)) ?? null;

export type Block = { why: "taken"; by: Claim } | { why: "before"; past: Past } | { why: "full" };

/** 찜하기 전에 알려야 할 것. 어느 화면에서 찜하든 여기를 거친다. */
export function blockOf(plan: Plan, gift: string): Block | null {
  const by = live(plan).find((c) => clashing(c.gift, gift));
  if (by) return { why: "taken", by };
  const past = given(plan).find((p) => clashing(p.gift, gift));
  if (past) return { why: "before", past };
  return live(plan).length >= MAX_CLAIMS ? { why: "full" } : null;
}

/** 줄마다 나중에 고친 것을 남긴다. 때가 같으면 지운 것, 그다음 글자 순서로 정해 어느 쪽에서 합쳐도 같다. */
function later<T extends Mark>(...lists: T[][]): T[] {
  const kept = new Map<string, T>();
  for (const x of lists.flat()) {
    const have = kept.get(x.id);
    const wins = !have || x.at > have.at || (x.at === have.at && (Number(!!x.off) - Number(!!have.off) || (JSON.stringify(x) > JSON.stringify(have) ? 1 : -1)) > 0);
    if (wins) kept.set(x.id, x);
  }
  return [...kept.values()].sort(early);
}

export const idsOf = (p: Plan) => [p.id, ...(p.was ?? [])];
/** 번호가 같거나, 전에 하나로 합친 목록 */
export const sameList = (a: Plan, b: Plan) => idsOf(a).some((id) => idsOf(b).includes(id));

/**
 * 서버가 없어 저마다 다른 주소를 들고 있을 수 있으므로, 두 판은 고친 때를 견줘 합친다.
 * 따로 만든 두 목록을 합칠 때는 글자 순서가 앞선 번호를 쓴다. 어느 휴대폰에서 어느 순서로 합쳐도 같은 목록이 된다.
 */
export function merge(a: Plan, b: Plan): Plan {
  const [id, ...was] = [...new Set([...idsOf(a), ...idsOf(b)])].sort();
  const to = a.at > b.at || (a.at === b.at && a.to >= b.to) ? a : b;
  const when = a.whenAt > b.whenAt || (a.whenAt === b.whenAt && JSON.stringify(a.when) >= JSON.stringify(b.when)) ? a : b;
  return { id: id!, to: to.to, at: to.at, when: when.when, whenAt: when.whenAt, claims: later(a.claims, b.claims), past: later(a.past, b.past), ...(was.length && { was }) };
}

/** 받는 분과 날짜만 남긴 목록. 달력처럼 식구가 아닌 곳에 적을 주소에 쓴다. */
export const bareOf = (plan: Plan): Plan => ({ ...plan, claims: [], past: [] });

/** 그날까지 찜했던 것을 '드린 선물'로 옮긴다. 그날이 지난 뒤에 새로 찜한 것은 그대로 둔다. */
export function close(plan: Plan, until: string, at = Date.now()): Plan {
  const done = live(plan).filter((c) => today(began(c)) <= until);
  const ids = new Set(done.map((c) => c.id));
  return {
    ...plan,
    past: later(plan.past, done.map(({ id, who, gift }) => ({ id, at, year: Number(until.slice(0, 4)), who, gift }))),
    claims: plan.claims.map((c) => (ids.has(c.id) ? { ...c, off: true, at: Math.max(at, c.at) } : c)),
  };
}

/** 자리가 모자라면 오래된 지운 표시부터 버린다. 지운 줄은 번호와 때만 남기므로 이만큼 쌓일 일은 드물다. */
function trim<T extends Mark>(list: T[]): T[] {
  if (list.length <= MAX_ROWS) return list;
  const kept = new Set([...list].sort((a, b) => Number(!!a.off) - Number(!!b.off) || b.at - a.at).slice(0, MAX_ROWS));
  return list.filter((x) => kept.has(x));
}

// 주소에 담기: 사람 이름과 선물이 들어 있어 서버로 가지 않는 # 뒤에만 둔다.
type PackedPast = [number, string, string, string?, number?, (0 | 1)?];
type Packed = [string, string, When | null, number, [string, string, string, number, 0 | 1, number?][], PackedPast[], number?, string[]?];

export function pack(plan: Plan): string {
  const row = (c: Claim): Packed[4][number] => (c.off ? [c.id, "", "", c.at, 1] : began(c) < c.at ? [c.id, c.who, c.gift, c.at, 0, began(c)] : [c.id, c.who, c.gift, c.at, 0]);
  const data: Packed = [
    plan.id,
    plan.to,
    plan.when,
    plan.at,
    trim(plan.claims).map(row),
    trim(plan.past).map((p) => (p.off ? [0, "", "", p.id, p.at, 1] : [p.year, p.who, p.gift, p.id, p.at, 0])),
    plan.whenAt,
  ];
  if (plan.was?.length) data.push(plan.was);
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const isId = (v: unknown) => typeof v === "string" && /^[a-z0-9]{1,10}$/.test(v);
/** 합친 목록의 번호를 담는 수. 열두 명이 저마다 만들었어도 들어간다 */
const MAX_WAS = 12;
const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, TEXT) : "");
/** 2100년이 넘는 때는 꾸며 낸 것이라 버린다. 날짜로 바꾸지 못하는 때를 담으면 그 휴대폰에서 화면이 다시 열리지 않는다. */
const time = (v: unknown) => (typeof v === "number" && v > 0 && v < Date.UTC(2100, 0) ? Math.floor(v) : 0);
const year = (v: unknown) => (Number.isInteger(v) && Number(v) > 1900 && Number(v) < 2100 ? Number(v) : 0);

function toWhen(v: unknown): When | null {
  const w = v as { kind?: string; month?: unknown; day?: unknown } | null;
  if (!w) return null;
  if (w.kind === "seol" || w.kind === "chuseok" || w.kind === "parents") return { kind: w.kind };
  if (w.kind !== "solar" && w.kind !== "lunar") return null;
  const [month, day] = [Number(w.month), Number(w.day)];
  const ok = Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= 31;
  return ok ? { kind: w.kind, month, day: Math.min(day, lastDay(w.kind, month)) } : null;
}

/** 남이 보낸 주소일 수 있으니 하나하나 확인하고, 틀리면 null. 드린 선물의 번호와 때가 없던 첫 판의 주소도 읽는다. */
export function unpack(code: string): Plan | null {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const [id, to, when, at, claims, past, whenAt, was] = JSON.parse(new TextDecoder().decode(bytes)) as Packed;
    if (!isId(id) || !Array.isArray(claims) || !Array.isArray(past)) return null;
    const date = toWhen(when);
    const others = Array.isArray(was) ? was.filter((x) => isId(x) && x !== id).slice(0, MAX_WAS) : [];
    return {
      id,
      to: text(to).slice(0, 20) || "엄마",
      at: time(at),
      when: date,
      whenAt: typeof whenAt === "number" ? time(whenAt) : date ? time(at) : 0,
      claims: trim(
        claims
          .map(([cid, who, gift, cat, off, since]) => ({ id: text(cid), who: text(who), gift: text(gift), at: time(cat), ...(time(since) && time(since) < time(cat) ? { since: time(since) } : {}), ...(off ? { off: true } : {}) }))
          .filter((c) => c.id && (c.off || (c.who && c.gift))),
      ),
      past: trim(
        past
          .map(([y, who, gift, pid, pat, off]) => ({ id: text(pid) || text(`${year(y)} ${text(who)} ${text(gift)}`), year: year(y), who: text(who), gift: text(gift), at: time(pat), ...(off ? { off: true } : {}) }))
          .filter((p) => p.off || (p.year && p.gift)),
      ),
      ...(others.length && { was: others }),
    };
  } catch {
    return null;
  }
}
