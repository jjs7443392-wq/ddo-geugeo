import { birthCode, birthOf, codeOf, DAY_NAME, setupOf, type Birth, type Given, type Setup } from "./hongsam";
import { blank, idsOf, live, clashing, merge, newPlan, pack, sameList, unpack, used, type Plan } from "./plan";

/** 찜 목록은 이 기기와 주고받는 주소에만 있다. 저장이 막힌 브라우저에서는 창을 닫을 때까지 여기 담아 두어, 다른 화면에 다녀와도 같은 목록에 찜한다. */
const held = new Map<string, string>();
const PLANS = "ddo:plans";
const NOW = "ddo:now";
const ME = "ddo:me";
const MINE = "ddo:mine";
const SENT = "ddo:sent";
const YEAR = "ddo:year";
const LEFT = "ddo:left";
const SEEN = "ddo:seen";

const get = (key: string) => {
  const here = held.get(key);
  if (here !== undefined) return here;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const set = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    held.delete(key);
    return true;
  } catch {
    held.set(key, value);
    return false;
  }
};

const listOf = (key: string) => (get(key) ?? "").split(" ").filter(Boolean);
const note = (key: string, id: string) => set(key, [...listOf(key).filter((x) => x !== id), id].slice(-200).join(" "));

export function savedPlans(): Plan[] {
  try {
    const list = JSON.parse(get(PLANS) ?? "[]") as Plan[];
    // 주소와 같은 문으로 걸러, 예전 모양으로 저장된 것도 지금 모양으로 읽는다
    return Array.isArray(list) ? list.filter((p) => p?.id && Array.isArray(p.claims) && Array.isArray(p.past)).flatMap((p) => unpack(pack(p)) ?? []) : [];
  } catch {
    return [];
  }
}

/** 저장했으면 참. 거짓이면 창을 닫을 때 사라지니 화면이 그렇게 알려야 한다. 비어 있는 목록과 이 목록에 합친 목록만 치우고, 적은 것이 있거나 단톡방에 보낸 목록은 몇 개든 버리지 않는다. */
export function savePlan(plan: Plan): boolean {
  const saved = set(PLANS, JSON.stringify([plan, ...savedPlans().filter((p) => !sameList(p, plan) && (!blank(p) || idsOf(p).some((id) => listOf(SENT).includes(id))))]));
  return set(NOW, plan.id) && saved;
}

/** 다른 창에서 목록을 고치면 부른다 */
export function onOtherTab(changed: () => void) {
  const heard = (e: StorageEvent) => e.key === PLANS && changed();
  window.addEventListener("storage", heard);
  return () => window.removeEventListener("storage", heard);
}

/** 받은 주소나 열어 둔 화면의 판을 이 기기에 저장된 같은 판과 합친다. 남이 이미 하나로 합쳐 보낸 주소면 내가 따로 둔 것까지 모은다. */
export const adopt = (plan: Plan): Plan => savedPlans().filter((p) => sameList(p, plan)).reduce(merge, plan);

/**
 * 처음 보는 목록의 주소를 열었는데, 같은 분 것을 이 휴대폰에서 따로 만들어 둔 것이 있으면 그 목록.
 * 둘이 저마다 첫 화면에서 찜하면 이렇게 된다. 겹친 선물이 있는 목록을 먼저 고른다. 다른 분일 수도 있어(두 집의 엄마) 합치기 전에 묻는다.
 */
export function rivalOf(got: Plan): Plan | null {
  const plans = savedPlans();
  if (plans.some((p) => sameList(p, got))) return null;
  const mine = plans.filter((p) => p.to === got.to && used(p));
  return mine.find((p) => clashOf(p, got)) ?? mine[0] ?? null;
}
/** 두 목록에 같은 선물이 있으면 그 두 찜 */
export function clashOf(mine: Plan, got: Plan) {
  for (const a of live(mine)) for (const b of live(got)) if (clashing(a.gift, b.gift)) return { mine: a, got: b };
  return null;
}

/** 이 기기에 저장된 같은 판. 따로 있다가 하나로 합친 것도 같은 판이다 */
export const savedOf = (plan: Plan) => savedPlans().find((p) => sameList(p, plan)) ?? null;
/** 달력에서 번호로 찾아온 판 */
export const planById = (id: string) => savedPlans().find((p) => idsOf(p).includes(id)) ?? null;

export function currentPlan(): Plan {
  const plans = savedPlans();
  return plans.find((p) => p.id === get(NOW)) ?? plans[0] ?? newPlan();
}

/** 목록에 적는 내 이름. 식구 누가 봐도 같은 사람을 가리켜야 해서 "나"는 쓰지 않는다. */
export const myName = () => get(ME) ?? "";
export const saveMyName = (who: string) => set(ME, who);

/** 이 휴대폰에서 찜한 것의 번호. 며느리가 둘인 집처럼 이름이 같은 식구가 넣은 것을 내 것으로 보지 않으려고 적어 둔다. */
export const isMine = (id: string) => listOf(MINE).includes(id);
export const markMine = (id: string) => note(MINE, id);
/** 단톡방에 보낸 목록. 비어 있어도 식구가 채워 돌려보내므로 치우지 않는다. */
export const markSent = (id: string) => note(SENT, id);

/** 홍삼 달력에서 고른 것. 한 사람만 사면 어떤지는 볼 때마다 눌러 보는 것이라 적어 두지 않는다. 생신은 찜 목록에 적어 둔 엄마 생신이 있으면 그것을 쓴다 */
export function savedYear(): Setup | null {
  const [code = "", birth] = (get(YEAR) ?? "").split(" ");
  const setup = setupOf(code);
  return setup && { ...setup, birth: birthOf(birth) ?? savedBirth() };
}
export const saveYear = (s: Setup) => set(YEAR, `${codeOf({ ...s, one: false })} ${s.birth ? birthCode(s.birth) : ""}`);
export function savedBirth(): Birth | null {
  const when = savedPlans().find((p) => p.to === "엄마" && (p.when?.kind === "lunar" || p.when?.kind === "solar"))?.when;
  return when && "month" in when ? when : null;
}

/** 마지막으로 드린 홍삼. 이 휴대폰에만 있고 주소에도 휴대폰 달력에도 넣지 않는다 */
export function savedLeft(): Given | null {
  try {
    const g = JSON.parse(get(LEFT) ?? "null") as Given | null;
    const whole = (n: unknown, most: number) => Number.isInteger(n) && Number(n) > 0 && Number(n) <= most;
    return g && (g.day === "other" || g.day in DAY_NAME) && /^\d{4}-\d{2}-\d{2}$/.test(g.date) && !Number.isNaN(Date.parse(g.date)) && whole(g.boxes, 4) && whole(g.pack, 200) && whole(g.eaters, 2) ? g : null;
  } catch {
    return null;
  }
}
export const saveLeft = (g: Given | null) => set(LEFT, JSON.stringify(g));

/** 우리 집 상자를 지난번에 연 날과 그날 남은 포. box: 어느 상자였는지. 상자를 고치면 견주지 않는다 */
export type Seen = { box: string; date: string; left: number };
export function savedSeen(): Seen | null {
  try {
    const s = JSON.parse(get(SEEN) ?? "null") as Seen | null;
    return s && typeof s.box === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && Number.isInteger(s.left) && s.left >= 0 ? s : null;
  } catch {
    return null;
  }
}
export const saveSeen = (s: Seen) => set(SEEN, JSON.stringify(s));
