import { blank, merge, newPlan, pack, unpack, type Plan } from "./plan";

/** 찜 목록은 이 기기와 주고받는 주소에만 있다. 저장이 막힌 브라우저에서는 창을 닫을 때까지 여기 담아 두어, 다른 화면에 다녀와도 같은 목록에 찜한다. */
const held = new Map<string, string>();
const PLANS = "ddo:plans";
const NOW = "ddo:now";
const ME = "ddo:me";
const MINE = "ddo:mine";
const SENT = "ddo:sent";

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

/** 저장했으면 참. 거짓이면 창을 닫을 때 사라지니 화면이 그렇게 알려야 한다. 비어 있는 목록만 치우고, 적은 것이 있거나 단톡방에 보낸 목록은 몇 개든 버리지 않는다. */
export function savePlan(plan: Plan): boolean {
  const saved = set(PLANS, JSON.stringify([plan, ...savedPlans().filter((p) => p.id !== plan.id && (!blank(p) || listOf(SENT).includes(p.id)))]));
  return set(NOW, plan.id) && saved;
}

/** 다른 창에서 목록을 고치면 부른다 */
export function onOtherTab(changed: () => void) {
  const heard = (e: StorageEvent) => e.key === PLANS && changed();
  window.addEventListener("storage", heard);
  return () => window.removeEventListener("storage", heard);
}

/** 받은 주소나 열어 둔 화면의 판을 이 기기에 저장된 같은 판과 합친다. */
export function adopt(plan: Plan): Plan {
  const mine = savedPlans().find((p) => p.id === plan.id);
  return mine ? merge(mine, plan) : plan;
}

/** 달력에서 번호로 찾아온 판 */
export const planById = (id: string) => savedPlans().find((p) => p.id === id) ?? null;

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
