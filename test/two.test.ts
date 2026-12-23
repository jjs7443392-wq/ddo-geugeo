// 식구들이 저마다 다른 휴대폰에서 찜했을 때. 휴대폰마다 저장하는 곳이 다르고, 오가는 것은 주소뿐이다.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { place, put } from "@/lib/claim";
import { began, live, merge, newPlan, pack, takenBy, unpack, type Plan } from "@/lib/plan";
import { noteOf } from "@/lib/send";
import { adopt, currentPlan, planById, rivalOf, savedOf, savedPlans, savePlan } from "@/lib/store";

const phones = new Map<string, Map<string, string>>();
/** 그 사람의 휴대폰을 손에 든다 */
function on(who: string) {
  const kept = phones.get(who) ?? new Map<string, string>();
  phones.set(who, kept);
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
}
afterEach(() => {
  phones.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const MOM = ["엄마", "부모님"];
/** 첫 화면에서 찜하고 단톡방에 보낸 주소 */
function claim(who: string, gift: string): string {
  on(who);
  const { plan } = place(gift, "부모님", MOM);
  const next = put(plan, who, gift);
  savePlan(next);
  vi.advanceTimersByTime(60_000);
  return pack(next);
}
/** 단톡방의 주소를 연다. 처음 보는 목록이고 같은 분 것이 따로 있으면 화면이 묻고, join이면 '하나로 합치기'를 누른다 */
function open(who: string, code: string, join = true): Plan {
  on(who);
  const got = unpack(code)!;
  const mine = rivalOf(got);
  const plan = mine && join ? merge(mine, got) : adopt(got);
  savePlan(plan);
  return plan;
}
const asks = (who: string, code: string) => (on(who), rivalOf(unpack(code)!) !== null);
const clash = (plan: Plan) => live(plan).filter((c) => takenBy(plan, c)).map((c) => `${takenBy(plan, c)!.who}, ${c.who} ${c.gift}`);
const all = (plan: Plan) => live(plan).map((c) => `${c.who} ${c.gift}`).sort();
/** 찜한 때가 같으면 번호로 앞뒤를 가리므로, 찜마다 시계를 조금씩 보낸다 */
beforeEach(() => void vi.useFakeTimers({ now: Date.UTC(2026, 11, 23) }));

describe("둘이 저마다 첫 화면에서 찜했다", () => {
  test("상대가 보낸 주소를 열면 묻고, 합치면 겹친 것을 안다", () => {
    claim("첫째", "정관장");
    const second = claim("둘째", "정관장");
    expect(asks("첫째", second)).toBe(true);
    const plan = open("첫째", second);
    expect(clash(plan)).toEqual(["첫째, 둘째 정관장"]);
    expect(savedPlans()).toEqual([plan]);
    expect(currentPlan()).toEqual(plan);
  });
  test("서로 상대 것을 열어 합쳐도 두 휴대폰에 같은 목록이 남는다", () => {
    const [first, second] = [claim("첫째", "정관장"), claim("둘째", "정관장")];
    expect(open("첫째", second)).toEqual(open("둘째", first));
  });
  test("합친 주소를 연 휴대폰에서는 묻지 않고, 따로 있던 것까지 하나가 된다", () => {
    claim("첫째", "정관장");
    const second = claim("둘째", "정관장");
    const both = pack(open("첫째", second));
    expect(asks("둘째", both)).toBe(false);
    // 번호가 어느 쪽으로 정해졌든, 처음 보는 목록이 아니라 내 목록으로 알아본다
    expect(live(savedOf(unpack(both)!)!).map((c) => c.who)).toEqual(["둘째"]);
    expect(clash(open("둘째", both))).toEqual(["첫째, 둘째 정관장"]);
    expect(savedPlans()).toHaveLength(1);
  });
  test("합친 뒤에는 단톡방에 남은 옛 주소와 달력에 적힌 옛 번호로도 합친 목록이 열린다", () => {
    const [first, second] = [claim("첫째", "정관장"), claim("둘째", "설화수")];
    const both = open("첫째", second);
    for (const old of [first, second]) {
      expect(asks("첫째", old)).toBe(false);
      expect(open("첫째", old)).toEqual(both);
      expect(planById(unpack(old)!.id)).toEqual(both);
    }
  });
  test("따로 두면 둘 다 남고 다시 묻지 않는다", () => {
    claim("첫째", "정관장");
    const second = claim("둘째", "정관장");
    open("첫째", second, false);
    expect(savedPlans()).toHaveLength(2);
    expect(asks("첫째", second)).toBe(false);
  });
  test("받는 분이 다르거나 내가 적은 것이 없으면 묻지 않는다", () => {
    const mom = claim("첫째", "정관장");
    on("사위");
    savePlan(put(newPlan("장모님"), "사위", "정관장"));
    expect(asks("사위", mom)).toBe(false);
    on("막내");
    savePlan(newPlan("엄마"));
    expect(asks("막내", mom)).toBe(false);
  });
  test("엄마 목록이 둘이면 겹친 선물이 있는 쪽과 합칠지 묻는다", () => {
    on("첫째");
    const [birth, seol] = [put(newPlan("엄마"), "첫째", "정관장"), put(newPlan("엄마"), "첫째", "꽃")];
    savePlan(birth);
    savePlan(seol);
    const second = claim("둘째", "정관장");
    on("첫째");
    expect(rivalOf(unpack(second)!)!.id).toBe(birth.id);
  });
});

describe("셋이 저마다 찜했다", () => {
  test("첫 주소를 둘이 따로 열고 답장하면, 나중 주소 하나만 열었을 때는 한 사람이 빠지고 둘 다 열면 모인다", () => {
    const first = claim("첫째", "정관장");
    const reply = (who: string, gift: string) => {
      const plan = open(who, first);
      vi.advanceTimersByTime(60_000);
      const next = put(plan, who, gift);
      savePlan(next);
      return pack(next);
    };
    const [second, third] = [reply("둘째", "설화수"), reply("셋째", "설화수")];
    expect(all(open("막내", third))).toEqual(["셋째 설화수", "첫째 정관장"]);
    const plan = open("막내", second);
    expect(all(plan)).toEqual(["둘째 설화수", "셋째 설화수", "첫째 정관장"]);
    expect(clash(plan)).toEqual(["둘째, 셋째 설화수"]);
    // 거꾸로 열어도 같다
    open("이모", second);
    expect(open("이모", third)).toEqual(plan);
  });
  test("셋이 저마다 만든 목록은 어떤 순서로 합쳐도 같은 목록이다", () => {
    const codes = [claim("첫째", "정관장"), claim("둘째", "정관장"), claim("셋째", "와인")];
    const made = [[0, 1, 2], [2, 1, 0], [1, 2, 0]].map((order, i) => order.map((k) => open(`식구${i}`, codes[k]!)).at(-1)!);
    expect(all(made[0]!)).toEqual(["둘째 정관장", "셋째 와인", "첫째 정관장"]);
    expect(made[1]).toEqual(made[0]);
    expect(made[2]).toEqual(made[0]);
    expect(unpack(pack(made[0]!))).toEqual(made[0]);
  });
});

describe("이미 찜한 것을 다른 이름으로 다시 찜했다", () => {
  test("목록과 단톡방 글에도 새 이름이 적히고, 먼저 찜한 차례는 그대로다", () => {
    const code = claim("둘째", "정관장");
    const { plan, mine } = place("정관장", "부모님", MOM);
    expect(mine).toBe(true);
    const next = put(plan, "첫째", "정관장");
    expect(live(next).map((c) => c.who)).toEqual(["첫째"]);
    expect(noteOf(next, null, "2026-12-20")).toContain("첫째: 정관장");
    expect(began(next.claims[0]!)).toBe(began(unpack(code)!.claims[0]!));
    // 옛 주소를 다시 열어도 옛 이름으로 돌아가지 않는다
    savePlan(next);
    expect(live(open("둘째", code)).map((c) => c.who)).toEqual(["첫째"]);
    expect(put(next, "첫째", "정관장")).toBe(next);
  });
});

test("꾸며 낸 번호는 주소에서 읽지 않는다", () => {
  const plan = { ...newPlan("엄마"), id: "abc", was: ["def", "<b>", "abc", "x".repeat(40)] };
  expect(unpack(pack(plan))!.was).toEqual(["def"]);
});
