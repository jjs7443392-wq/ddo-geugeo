import { began, blockOf, given, live, newId, nextAt, placeFor, sameGift, used, type Past, type Plan } from "./plan";
import { currentPlan, isMine, markMine, savedPlans, savePlan } from "./store";
import type { Occasion } from "./types";

/**
 * 그 선물을 넣을 찜 목록을 고른다.
 * ask: 누구 목록인지 헷갈리거나 먼저 알릴 것이 있어, 넣지 않고 찜 화면에서 물어야 한다. mine: 이 휴대폰에서 이미 찜했다.
 * whose: 이분들 목록에만 바로 넣는다. 엄마 선물을 아빠 목록에 넣지 않으려고 둔다. told: 전에 드린 선물이라고 이미 알렸다.
 */
export function place(gift: string, occasion: Occasion, whose?: string[], told = false): { plan: Plan; ask: boolean; mine: boolean } {
  const { plan, sure } = placeFor(occasion, currentPlan(), savedPlans());
  const mine = live(plan).some((c) => isMine(c.id) && sameGift(c.gift, gift));
  const other = !!whose && used(plan) && !whose.includes(plan.to);
  const block = blockOf(plan, gift);
  return { plan, ask: other || !sure || (!mine && !!block && !(told && block.why === "before")), mine };
}

/** 지난번에 드린 선물을 적어 둘 목록과, 그해에 적어 둔 것. 누구 목록인지 헷갈리면 없음 */
export function pastOf(year: number, occasion: Occasion, whose: string[]): { plan: Plan; past: Past | null } | null {
  const { plan, sure } = placeFor(occasion, currentPlan(), savedPlans());
  if (!sure || (used(plan) && !whose.includes(plan.to))) return null;
  return { plan, past: given(plan).find((p) => p.year === year) ?? null };
}
/** 그해에 드린 선물을 적는다. 잘못 고르고 다시 고른 것(old)은 지운다. gift가 없으면 지우기만 한다 */
export function keepPast(plan: Plan, year: number, gift: string | null, old: Past | null): Plan {
  const next: Plan = {
    ...plan,
    past: [...plan.past.map((p) => (p.id === old?.id ? { ...p, off: true, at: nextAt(p.at) } : p)), ...(gift ? [{ id: newId(), at: Date.now(), year, who: "", gift }] : [])],
  };
  savePlan(next);
  return next;
}

/** 내 것으로 표시하고 목록에 넣는다. 이 휴대폰에서 이미 찜한 선물이면 이름만 고친다: 둘째를 잘못 누르고 첫째로 다시 누른 것이다. */
export function put(plan: Plan, who: string, gift: string): Plan {
  const mine = live(plan).find((c) => isMine(c.id) && sameGift(c.gift, gift));
  if (mine) return mine.who === who ? plan : { ...plan, claims: plan.claims.map((c) => (c.id === mine.id ? { ...c, who, since: began(c), at: nextAt(c.at) } : c)) };
  const id = newId();
  markMine(id);
  return { ...plan, claims: [...plan.claims, { id, who, gift, at: Date.now() }] };
}
