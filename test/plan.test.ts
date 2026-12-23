import { afterEach, describe, expect, test, vi } from "vitest";
import { googleEvent, planLink, toIcs } from "@/lib/calendar";
import { lastDay, lunarToSolar, nextDates, today } from "@/lib/dates";
import { eventName } from "@/lib/words";
import { blockOf, close, given, live, MAX_CLAIMS, merge, newPlan, pack, placeFor, sameGift, takenBy, unpack, type Plan } from "@/lib/plan";
import { adopt, savedPlans, savePlan } from "@/lib/store";

const base: Plan = { ...newPlan("엄마", 1), id: "abc123" };
const past = (id: string, year: number, gift: string, at = 1, off?: boolean) => ({ id, at, year, who: "", gift, ...(off ? { off } : {}) });
const birthday = { kind: "lunar", month: 3, day: 15 } as const;
const claim = (id: string, who: string, gift: string, at: number, off?: boolean) => ({ id, who, gift, at, ...(off ? { off } : {}) });

describe("음력", () => {
  test.each([
    [2024, "2024-02-10", "2024-09-17"],
    [2025, "2025-01-29", "2025-10-06"],
    [2026, "2026-02-17", "2026-09-25"],
    [2027, "2027-02-07", "2027-09-15"],
    [2028, "2028-01-27", "2028-10-03"],
    [2029, "2029-02-13", "2029-09-22"],
    [2030, "2030-02-03", "2030-09-12"],
  ])("%i년 설날과 추석", (year, seol, chuseok) => {
    expect(lunarToSolar(year, 1, 1)).toBe(seol);
    expect(lunarToSolar(year, 8, 15)).toBe(chuseok);
  });
  test("윤달이 낀 해에도 앞의 평달을 쓴다", () => {
    expect(lunarToSolar(2025, 6, 1)).toBe("2025-06-25"); // 윤6월은 7월 25일에 시작
  });
  test("섣달 생신은 양력으로 다음 해에 온다", () => {
    const [first] = nextDates({ kind: "lunar", month: 12, day: 20 }, "2026-12-22");
    expect(first).toBe(lunarToSolar(2026, 12, 20));
    expect(first?.startsWith("2027-01")).toBe(true);
  });
  test("그 달에 30일이 없으면 마지막 날", () => {
    for (let y = 2026; y < 2032; y++) expect(lunarToSolar(y, 2, 30)).not.toBeNull();
  });
  test("2월 29일 생일은 평년에 28일", () => {
    expect(nextDates({ kind: "solar", month: 2, day: 29 }, "2026-12-22", 2)).toEqual(["2027-02-28", "2028-02-29"]);
  });
  test("한국 자정이 지나면 날이 바뀐다", () => {
    expect(today(Date.UTC(2026, 11, 21, 15, 0))).toBe("2026-12-22");
  });
});

describe("찜", () => {
  test("같은 이름으로 시작하면 같은 선물", () => {
    expect(sameGift("정관장 (KGC인삼공사 브랜드)", "정관장 홍삼정")).toBe(true);
    expect(sameGift("설화수", "정관장")).toBe(false);
    expect(sameGift("", "정관장")).toBe(false);
  });
  test("한글로 적든 영문으로 적든 같은 선물", () => {
    expect(sameGift("구찌", "Gucci")).toBe(true);
    expect(sameGift("에르메스 스카프", "Hermès")).toBe(true);
    expect(sameGift("돈나무", "금전수 (돈나무)")).toBe(true);
  });
  test("먼저 찜한 사람을 알려 준다", () => {
    const plan = { ...base, claims: [claim("a", "누나", "정관장", 5), claim("b", "나", "정관장 홍삼정", 9)] };
    expect(takenBy(plan, plan.claims[1]!)?.who).toBe("누나");
    expect(takenBy(plan, plan.claims[0]!)).toBeNull();
  });
  test("같은 때에 찜했으면 한 사람만 먼저로 본다", () => {
    const plan = { ...base, claims: [claim("a", "누나", "정관장", 5), claim("b", "형", "정관장", 5)] };
    expect(plan.claims.map((c) => takenBy(plan, c)?.who ?? null)).toEqual([null, "누나"]);
  });
  test("두 판을 어느 쪽에서 합쳐도 같다", () => {
    const a = { ...base, at: 3, claims: [claim("a", "누나", "설화수", 5), claim("c", "나", "꽃", 2)] };
    const b = { ...base, at: 7, to: "장모님", claims: [claim("a", "누나", "설화수", 8, true), claim("b", "동생", "와인", 6)] };
    expect(merge(a, b)).toEqual(merge(b, a));
    expect(live(merge(a, b)).map((c) => c.who)).toEqual(["나", "동생"]);
    expect(merge(a, b).to).toBe("장모님");
    expect(merge(a, merge(a, b))).toEqual(merge(a, b));
  });
  test("날짜를 모르는 식구가 나중에 찜해도 생신이 남는다", () => {
    const mine = { ...base, when: birthday, whenAt: 10, claims: [claim("a", "막내", "정관장", 5)] };
    const theirs = { ...base, claims: [claim("a", "막내", "정관장", 5), claim("b", "첫째", "꽃", 99)] };
    for (const both of [merge(mine, theirs), merge(theirs, mine)]) {
      expect(both.when).toEqual(birthday);
      expect(live(both)).toHaveLength(2);
    }
  });
  test("같은 때에 서로 다른 분을 골라도 합친 결과는 하나다", () => {
    const [a, b] = [{ ...base, to: "엄마" }, { ...base, to: "아빠" }];
    expect(merge(a, b)).toEqual(merge(b, a));
  });
  test("지난 뒤에는 드린 선물로 옮기고, 옛 주소와 합쳐도 되살아나지 않는다", () => {
    const old = { ...base, claims: [claim("a", "누나", "설화수", 5)] };
    const closed = close(old, "2026-05-08", 100);
    expect(live(merge(old, closed))).toEqual([]);
    expect(given(closed)).toMatchObject([{ year: 2026, who: "누나", gift: "설화수" }]);
    // 두 사람이 저마다 옮겨도 한 번만 적힌다
    expect(given(merge(closed, close(old, "2026-05-08", 200)))).toHaveLength(1);
  });
  test("그날이 지난 뒤에 새로 찜한 것은 옮기지 않는다", () => {
    const [before, later] = [Date.UTC(2026, 4, 7), Date.UTC(2026, 11, 20)];
    const closed = close({ ...base, claims: [claim("a", "누나", "설화수", before), claim("b", "나", "꽃", later)] }, "2026-05-08", Date.UTC(2026, 11, 22));
    expect(live(closed).map((c) => c.gift)).toEqual(["꽃"]);
    expect(given(closed).map((p) => p.gift)).toEqual(["설화수"]);
  });
  test("지운 드린 선물은 옛 주소를 다시 열어도 되살아나지 않는다", () => {
    const old = { ...base, past: [past("p", 2025, "와인")] };
    const erased = { ...base, past: [past("p", 2025, "와인", 50, true)] };
    expect(given(merge(old, erased))).toEqual([]);
    expect(given(merge(erased, unpack(pack(old))!))).toEqual([]);
  });
  test("어느 화면에서 찜하든 먼저 찜한 사람, 드린 적, 가득 참을 알린다", () => {
    const plan = { ...base, claims: [claim("a", "누나", "정관장", 5)], past: [past("p", 2025, "와인")] };
    expect(blockOf(plan, "정관장 홍삼정")).toMatchObject({ why: "taken", by: { who: "누나" } });
    expect(blockOf(plan, "와인")).toMatchObject({ why: "before", past: { year: 2025 } });
    expect(blockOf(plan, "꽃")).toBeNull();
    const full = { ...base, claims: Array.from({ length: MAX_CLAIMS }, (_, i) => claim(`c${i}`, "나", `물건 ${"가나다라마바사아자차카타"[i]}`, i)) };
    expect(blockOf(full, "꽃")).toEqual({ why: "full" });
  });
});

describe("주소", () => {
  test("담았다가 그대로 꺼낸다", () => {
    const plan: Plan = { ...base, when: { kind: "lunar", month: 3, day: 15 }, claims: [claim("a", "큰누나", "발베니 12년 🥃", 5), claim("b", "나", "꽃", 6)], whenAt: 9, past: [past("p", 2025, "정관장", 7)] };
    expect(unpack(pack(plan))).toEqual(plan);
    expect(pack(plan)).toMatch(/^[\w-]+$/);
  });
  test("지운 표시가 많이 쌓여도 새로 찜한 것은 빠지지 않는다", () => {
    const plan = { ...base, claims: [...Array.from({ length: 60 }, (_, i) => claim(`d${i}`, "나", "꽃", i, true)), claim("new", "나", "와인", 999)] };
    expect(live(unpack(pack(plan))!).map((c) => c.gift)).toEqual(["와인"]);
  });
  test("지운 줄은 번호와 때만 남기고, 백 개 가까이 쌓여도 옛 주소에서 되살아나지 않는다", () => {
    const old = { ...base, claims: Array.from({ length: 100 }, (_, i) => claim(`d${i}`, "나", "비밀선물", i)), past: [past("p", 2024, "비밀선물", 1)] };
    const erased = { ...base, claims: old.claims.map((c) => ({ ...c, off: true, at: 900 })), past: [past("p", 2024, "비밀선물", 900, true)] };
    const back = unpack(pack(erased))!;
    expect(JSON.stringify(back)).not.toContain("비밀선물");
    expect(live(merge(old, back))).toEqual([]);
    expect(given(merge(old, back))).toEqual([]);
  });
  test("GenRank.com에 있는 긴 이름도 잘리지 않는다", () => {
    const gift = "POP MART 헬로키티 앤 프렌즈 스위트 드림 버블하우스 시리즈 씬세트 피규어 키링 Piece";
    expect(live(unpack(pack({ ...base, claims: [claim("a", "나", gift, 1)] }))!)[0]!.gift).toBe(gift);
  });
  test("첫 판에서 만든 주소도 읽는다", () => {
    const code = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(["abc", "엄마", birthday, 7, [["a", "막내", "꽃", 5, 0]], [[2025, "", "정관장"]]]))));
    expect(unpack(code)).toMatchObject({ when: birthday, whenAt: 7, claims: [{ gift: "꽃" }], past: [{ year: 2025, gift: "정관장" }] });
    expect(unpack(code)!.past[0]!.id).not.toBe("");
  });
  test("망가졌거나 꾸며 낸 주소는 받지 않는다", () => {
    expect(unpack("이상한말")).toBeNull();
    expect(unpack("e30")).toBeNull();
    const evil = btoa(JSON.stringify(["abc", "x".repeat(900), { kind: "solar", month: 99, day: 1 }, 1, [["a", "b", 3, 1, 0]], []]));
    expect(unpack(evil)).toMatchObject({ when: null, claims: [] });
    expect(unpack(evil)?.to.length).toBeLessThanOrEqual(40);
  });
});

describe("달력", () => {
  const plan: Plan = { ...newPlan("엄마"), id: "abc123", when: { kind: "lunar", month: 3, day: 15 }, whenAt: 5, claims: [{ id: "c", who: "둘째", gift: "정관장", at: 9 }], past: [{ id: "p", year: 2025, who: "", gift: "설화수", at: 9 }] };
  const input = { id: "abc123", to: "엄마", when: { kind: "lunar", month: 3, day: 15 } as const, link: planLink("https://ddo-geugeo.vercel.app", plan), from: "2026-12-22" };
  test("5년치 생신과 2주 전 알림을 넣는다", () => {
    const ics = toIcs(input);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(10);
    expect(ics).toContain("SUMMARY:엄마 생신 2주 전\\, 선물 맞추기");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
  test("2주가 안 남았으면 그날만 넣는다", () => {
    const ics = toIcs({ ...input, when: { kind: "solar", month: 12, day: 25 } });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(9);
    expect(googleEvent({ ...input, when: { kind: "solar", month: 12, day: 25 } })).toMatchObject({ day: "2026-12-25", ahead: false });
  });
  test("구글 달력에는 2주 전 하루를 넣고, 찜한 내용은 싣지 않는다", () => {
    const got = googleEvent(input)!;
    expect(got).toMatchObject({ day: "2027-04-07", ahead: true });
    expect(got.url).toContain("20270407%2F20270408");
    // 주소에 담긴 것은 받는 분과 날짜뿐이다
    const link = new URL(got.url).searchParams.get("details")!.split(" ").at(-1)!;
    const inside = unpack(new URLSearchParams(link.split("#")[1]).get("p")!)!;
    expect(inside).toMatchObject({ id: "abc123", to: "엄마", when: plan.when, claims: [], past: [] });
    // 휴대폰에 남은 목록과 합치면 찜한 것도 드린 것도 그대로다
    expect(merge(plan, inside)).toEqual(plan);
    expect(merge(inside, plan)).toEqual(plan);
  });
  test("그 달에 없는 날은 고를 수 없다", () => {
    expect([lastDay("solar", 2), lastDay("solar", 4), lastDay("solar", 1), lastDay("lunar", 2)]).toEqual([29, 30, 31, 30]);
  });
});

describe("찜을 넣을 목록", () => {
  const some = [claim("a", "누나", "꽃", 5)];
  const mom: Plan = { ...newPlan("엄마", 1), claims: some };
  const dad: Plan = { ...newPlan("아빠", 1), claims: some };
  const shop: Plan = { ...newPlan("개업하는 집", 1), claims: some };
  const kid: Plan = { ...newPlan("아이", 1), claims: some };
  const at = (...args: Parameters<typeof placeFor>) => {
    const { plan, sure } = placeFor(...args);
    return [plan.to, sure];
  };
  test("개업과 아이 선물은 엄마 목록에 넣지 않고 새 목록을 만든다", () => {
    expect(at("개업", mom, [mom])).toEqual(["개업하는 집", true]);
    expect(at("아이", mom, [mom])).toEqual(["아이", true]);
  });
  test("맞는 목록이 하나면 거기에 넣는다", () => {
    expect(placeFor("부모님", mom, [mom])).toEqual({ plan: mom, sure: true });
    expect(placeFor("부모님", shop, [shop, mom])).toEqual({ plan: mom, sure: true });
    expect(at("부모님", newPlan(), [])).toEqual(["엄마", true]);
  });
  test("엄마 목록과 아빠 목록이 있으면 누구 것인지 묻는다", () => {
    expect(at("부모님", dad, [dad, mom])).toEqual(["아빠", false]);
    expect(at("부모님", shop, [shop, mom, dad])).toEqual(["엄마", false]);
    expect(at("누구에게나", mom, [mom, dad])).toEqual(["엄마", false]);
  });
  test("명절 선물은 생신 목록에 그냥 넣지 않는다", () => {
    const birth: Plan = { ...mom, when: birthday };
    const { plan, sure } = placeFor("명절", birth, [birth]);
    expect([plan.id === birth.id, sure]).toEqual([false, false]);
    expect(placeFor("명절", { ...mom, when: { kind: "seol" } }, []).sure).toBe(true);
  });
  test("한 번 가는 집은 다른 집일 수 있으니 묻는다", () => {
    expect(placeFor("개업", mom, [mom, shop])).toEqual({ plan: shop, sure: false });
  });
  test("이름만 적은 선물은 아이나 개업 목록에 그냥 넣지 않는다", () => {
    expect(at("누구에게나", kid, [kid])).toEqual(["아이", false]);
    expect(at("누구에게나", mom, [mom])).toEqual(["엄마", true]);
  });
});

describe("이 기기에 저장하기", () => {
  afterEach(() => vi.unstubAllGlobals());
  const shelf = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  };
  test("예전 화면에서 날짜를 고쳐도, 다른 창에서 합친 찜이 남는다", () => {
    vi.stubGlobal("localStorage", shelf());
    const first = { ...base, claims: [claim("a", "막내", "꽃", 5)] };
    savePlan({ ...first, claims: [...first.claims, claim("b", "첫째", "와인", 9)] });
    expect(savePlan(adopt({ ...first, when: birthday, whenAt: 20 }))).toBe(true);
    expect(savedPlans()[0]).toMatchObject({ when: birthday, claims: [{ gift: "꽃" }, { gift: "와인" }] });
  });
  test("저장이 막혔으면 그렇다고 알리고, 창을 닫을 때까지는 기억한다", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("막힘"); } });
    expect(savePlan(base)).toBe(false);
    expect(savedPlans()).toEqual([base]);
  });
});

describe("날 이름", () => {
  test("아이에게는 생일, 어른에게는 생신", () => {
    expect(eventName("아이", { kind: "solar", month: 5, day: 1 })).toBe("아이 생일");
    expect(eventName("엄마", { kind: "lunar", month: 3, day: 15 })).toBe("엄마 생신");
  });
});
