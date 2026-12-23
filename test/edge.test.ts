// 처음 보는 눈으로 틀린 결과를 내 본 것들. 고치기 전 코드에서는 모두 실패한다.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET as names } from "@/app/names/route";
import { aloneIn } from "@/components/Alone";
import { toIcs } from "@/lib/calendar";
import { today } from "@/lib/dates";
import { search, toIndex } from "@/lib/find";
import { giftBook, trailsOf } from "@/lib/genrank";
import { toTopics } from "@/lib/odds";
import { close, given, live, merge, newPlan, pack, sameGift, takenBy, unpack, type Plan } from "@/lib/plan";
import { GIFT_SLUGS } from "@/lib/questions";
import { reasonFor, toBook, toQuestion, toTrails } from "@/lib/shape";
import { markSent, savedPlans, savePlan } from "@/lib/store";
import type { Question } from "@/lib/types";
import { afterVerdict, giftVerdict, homeTitle, questionVerdict } from "@/lib/verdict";
import { josa, planTitle } from "@/lib/words";
import { bulk, history, results, runs, WEEK } from "./fixture.mjs";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

/** "가나다" = 가, 나, 다 순서로 말한 답. called로 이름을 붙인다 */
function ask(answers: string[], called: Record<string, string>): Question {
  const keys = [...new Set(answers.join(""))];
  return {
    slug: "q",
    text: "부모님 선물 추천해 줘",
    occasion: "부모님",
    ais: answers.map((_, i) => ({ id: `ai${i}`, label: `AI${i}`, sources: [] })),
    silent: [],
    gifts: keys
      .map((n) => ({ id: n, slug: n, name: called[n] ?? n, said: answers.flatMap((a, i) => (a.includes(n) ? [{ ai: `ai${i}`, rank: a.indexOf(n) + 1, why: null }] : [])) }))
      .sort((a, b) => b.said.length - a.said.length),
  };
}
const gift = (q: Question, name: string) => q.gifts.find((g) => g.name === name)!;
const base: Plan = { ...newPlan("엄마", 1), id: "abc123" };

describe("찜 목록을 잃지 않는다", () => {
  afterEach(() => vi.unstubAllGlobals());
  const shelf = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  };
  test("빈 목록을 아무리 새로 만들어도 적어 둔 목록은 밀려나지 않는다", () => {
    vi.stubGlobal("localStorage", shelf());
    savePlan({ ...base, claims: [{ id: "a", who: "첫째", gift: "정관장", at: 5 }] });
    for (let i = 0; i < 30; i++) savePlan(newPlan("아빠"));
    expect(savedPlans().map((p) => live(p).length)).toEqual([0, 1]);
  });
  test("적은 목록은 열두 개가 넘어도 남는다", () => {
    vi.stubGlobal("localStorage", shelf());
    for (let i = 0; i < 20; i++) savePlan({ ...newPlan("엄마"), claims: [{ id: "a", who: "첫째", gift: "정관장", at: 5 }] });
    expect(savedPlans()).toHaveLength(20);
  });
  test("뺀 표시만 남은 목록도 지켜, 옛 주소가 되살리지 않는다", () => {
    vi.stubGlobal("localStorage", shelf());
    savePlan({ ...base, claims: [{ id: "a", who: "", gift: "", at: 9, off: true }] });
    for (let i = 0; i < 12; i++) savePlan(newPlan("아빠"));
    expect(savedPlans().some((p) => p.id === base.id)).toBe(true);
  });
  test("단톡방에 보낸 빈 목록은 식구가 채워 돌려보낼 때까지 남는다", () => {
    vi.stubGlobal("localStorage", shelf());
    savePlan(base);
    markSent(base.id);
    savePlan(newPlan("아빠"));
    savePlan(newPlan("엄마"));
    expect(savedPlans().map((p) => p.id === base.id)).toEqual([false, true]);
  });
  test("뺐다가 되돌려도 먼저 찜한 사람은 그대로고, 주소로 오가도 남는다", () => {
    const back = { id: "a", who: "첫째", gift: "정관장", at: 900, since: 5 };
    const plan = unpack(pack({ ...base, claims: [back, { id: "b", who: "막내", gift: "정관장", at: 50 }] }))!;
    expect(live(plan).map((c) => takenBy(plan, c)?.who ?? null)).toEqual([null, "첫째"]);
    expect(merge(plan, { ...base, claims: [{ id: "a", who: "", gift: "", at: 800, off: true }] }).claims[0]).toEqual(back);
  });
  test("그날 뒤에 뺐다 되돌린 것도 드린 선물로 옮긴다", () => {
    const [before, after] = [Date.UTC(2026, 4, 1), Date.UTC(2026, 4, 9)];
    expect(given(close({ ...base, claims: [{ id: "a", who: "첫째", gift: "정관장", at: after, since: before }] }, "2026-05-08", after))).toHaveLength(1);
  });
  test("날짜로 바꿀 수 없는 때가 담긴 주소를 열어도 화면이 멈추지 않는다", () => {
    for (const at of [1e17, -1, 5e15]) {
      const plan = unpack(pack({ ...base, claims: [{ id: "a", who: "첫째", gift: "꽃", at }], past: [{ id: "p", at: 1, year: 1e9, who: "", gift: "와인" }] }))!;
      expect(today(live(plan)[0]!.at)).toBe("1970-01-01");
      expect(given(plan)).toEqual([]);
    }
  });
});

describe("같은 선물인지", () => {
  test.each([
    ["Apple", "애플망고"],
    ["발렌타인", "발렌타인데이 초콜릿"],
    ["파카", "파커 만년필"],
    ["안마의자", "마사지건"],
    ["라미", "라미네이트 액자"],
  ])("%s와 %s는 다르다", (a, b) => expect(sameGift(a, b)).toBe(false));
  test("다른 낱말 속에 든 이름은 찾지 않는다", () => {
    const q = ask(["가", "나", "다", "라"], { 가: "Apple", 나: "LAMY", 다: "Lloyd", 라: "Parker" });
    const index = toIndex({ week: WEEK, questions: [q] });
    for (const typed of ["파인애플", "애플망고", "세라미드", "안드로이드폰", "파카"]) expect(search(index, [], typed)).toEqual([]);
  });
  test("받는 분이나 '선물'을 붙여 적어도 찾는다", () => {
    const at = (slug: string, text: string, name: string) => ({ ...ask(["가"], { 가: name }), slug, text });
    const book = { week: WEEK, questions: [at("beauty-best-general-4", "부모님 선물용 화장품", "설화수"), at("food-makgeolli-best-general-4", "막걸리", "지평")] };
    const index = toIndex(book);
    for (const typed of ["엄마설화수", "부모님께 설화수", "설화수 선물", "설화"]) expect(search(index, [], typed)).toMatchObject([{ entry: { name: "설화수" } }]);
    expect(search(index, toTopics(book, index), "막걸리 선물")[0]).toMatchObject({ topic: { slug: "food-makgeolli-best-general-4" } });
    expect(search(index, toTopics(book, index), "엄마설화수화장품")).toContainEqual(expect.objectContaining({ entry: expect.objectContaining({ name: "설화수" }) }));
    expect(search(index, [], "엄마 선물")).toEqual([]);
  });
  // 처음에도 맞던 것과, 새 규칙이 한 번 망가뜨렸던 것
  test.each([
    ["삼성전자 갤럭시 버즈4", "삼성전자갤럭시버즈4"],
    ["유니 제트스트림 퓨어몰트", "유니제트스트림"],
    ["여성 디올 향수", "여성디올향수"],
    ["파카", "파카 만년필"],
    ["삼성갤럭시A37", "삼성 갤럭시 A37"],
    ["파카 조터 XL", "Parker"],
    ["더 히스토리 오브 후", "The History of Whoo"],
    ["구찌스카프", "Gucci"],
    ["Dr. G 크림", "닥터지"],
  ])("%s와 %s는 같다", (a, b) => expect(sameGift(a, b)).toBe(true));
  test("핸드크림을 적으면 화장품이 아니라 핸드크림을 물은 질문이 먼저다", () => {
    const at = (slug: string, text: string) => ({ ...ask(["가"], {}), slug, text });
    const book = { week: WEEK, questions: [at("beauty-best-general-4", "부모님 선물용 화장품"), at("beauty-bath-best-hand-cream", "핸드크림")] };
    expect(search([], toTopics(book, []), "핸드크림")).toMatchObject([{ topic: { slug: "beauty-bath-best-hand-cream" } }]);
  });
});

describe("겹치는 것을 덜 겹친다고 하지 않는다", () => {
  const q = ask(["가나", "가다", "가", "가", "가", "가"], { 가: "정관장", 나: "정관장 홍삼정 에브리타임", 다: "풀리오" });
  test("모두가 말한 브랜드의 물건은 한 곳만 말했어도 겹치기 쉽다", () => {
    expect(aloneIn(q).map((g) => g.name)).toEqual(["풀리오"]);
    const v = giftVerdict(gift(q, "정관장 홍삼정 에브리타임"), q);
    expect(v.title).toBe("정관장 홍삼정 에브리타임, 겹치기 쉽습니다");
    expect(v.lead).toBe("AI 6곳 가운데 이 이름은 AI0만 말했지만, 브랜드가 같은 정관장은 6곳이 맨 먼저 권했습니다.");
  });
  test("정관장을 피하라면서 또 홍삼을 먼저 권하지 않는다", () => {
    const more = ask(["가나", "가다", "가라", "가"], { 가: "정관장", 나: "참다한", 다: "휴테크", 라: "투미" });
    const kinds: Record<string, string[]> = { 정관장: ["홍삼"], 참다한: ["홍삼"], 휴테크: ["안마기"] };
    const known = { ...more, gifts: more.gifts.map((g) => ({ ...g, kinds: kinds[g.name] })) };
    expect(aloneIn(known).map((g) => g.name)).toEqual(["휴테크", "투미", "참다한"]);
    // 안마기를 보다가 바꾸러 왔으면 안마기도 뒤로 간다
    const pulio = { ...known.gifts.find((g) => g.name === "휴테크")!, id: "x", name: "풀리오" };
    expect(aloneIn({ ...known, gifts: [...known.gifts, pulio] }, "x").map((g) => g.name)[0]).toBe("투미");
  });
  test("브랜드만 적힌 이름이 없어도, 첫 낱말이 같은 이름을 다른 곳이 말했으면 덜 겹친다고 하지 않는다", () => {
    const more = ask(["가", "가", "나", "다"], { 가: "록시땅 시어 버터", 나: "록시땅 엑스퍼트", 다: "이솝" });
    expect(aloneIn(more).map((g) => g.name)).toEqual(["이솝"]);
    expect(giftVerdict(gift(more, "록시땅 엑스퍼트"), more)).toMatchObject({
      title: "록시땅 엑스퍼트, 겹칠 수도 있습니다",
      lead: "AI 4곳 가운데 이 이름은 AI2만 말했지만, 첫 낱말이 같은 이름을 다른 2곳도 말했습니다(록시땅 시어 버터).",
    });
  });
  test("맡은 선물과 같은 브랜드를 다음에 겹칠 것으로 알리지 않는다", () => {
    const more = ask(["가나", "가나", "가다", "가다", "가라"], { 가: "정관장", 나: "정관장 홍삼정", 다: "풀리오", 라: "설화수" });
    const v = afterVerdict(gift(more, "정관장"), more);
    expect(v.title).toBe("정관장을 빼면 AI 두 곳이 풀리오를 맨 앞에 둡니다");
    expect(v.lead).toContain("정관장과 그 브랜드의 다른 이름을 빼고");
  });
  test("셋이 비기면 셋 다 적는다", () => {
    const v = questionVerdict(ask(["가", "가", "나", "나", "다", "다"], { 가: "정관장", 나: "설화수", 다: "풀리오" }));
    expect(v.title).toBe("정관장, 설화수, 풀리오 가운데 하나입니다");
    expect(v.lead).toBe("AI 6곳 가운데 2곳이 정관장, 2곳이 설화수, 2곳이 풀리오부터 말했습니다.");
  });
  test("화장품을 물은 답을 엄마 선물의 답이라고 하지 않는다", () => {
    const beauty = { ...ask(["가", "가"], { 가: "설화수" }), slug: "beauty-best-general-4", text: "부모님 선물용 화장품 브랜드 추천해 줘" };
    expect(homeTitle(beauty)).toBe("부모님 선물용 화장품 브랜드, AI 2곳이 모두 설화수부터 권했습니다");
    expect(homeTitle({ ...beauty, slug: "products-best-general-2" })).toBe("엄마 선물, AI 2곳이 모두 설화수부터 권했습니다");
  });
});

describe("AI가 댄 이유", () => {
  test("이름이 다른 낱말의 앞부분일 뿐이면 옮기지 않는다", () => {
    expect(reasonFor("후기가 많고 재구매가 많은 제품을 고르는 편이 안전해요.", "후")).toBeNull();
    expect(reasonFor("설화수는 부모님 세대가 가장 많이 아는 화장품이에요.", "설화")).toBeNull();
    expect(reasonFor("후는 부모님 세대가 가장 많이 아는 궁중 화장품이에요.", "후")).not.toBeNull();
  });
  test("숫자 사이의 쌍점에서 문장을 자르지 않는다", () => {
    const line = "금전수는 흙과 모래를 7:3 비율로 섞어 주면 초보자도 키우기 쉬워요.";
    expect(reasonFor(line, "금전수")).toBe(line);
  });
});

describe("달력과 이름", () => {
  const input = { id: "abc123", to: "엄마", link: "x", from: "2026-12-22" };
  const ids = (day: number) => [...toIcs({ ...input, when: { kind: "lunar", month: 3, day } }).matchAll(/UID:(\S+)/g)].map((m) => m[1]);
  test("날짜를 고쳐 다시 넣어도 일정 번호가 같다", () => {
    expect(ids(16)).toEqual(ids(15));
    expect(new Set(ids(15)).size).toBe(10);
  });
  test("음력 섣달 생신이 양력 한 해에 두 번 와도 번호가 겹치지 않는다", () => {
    const all = [...toIcs({ ...input, when: { kind: "lunar", month: 12, day: 1 } }).matchAll(/UID:(\S+)/g)].map((m) => m[1]);
    expect(new Set(all).size).toBe(all.length);
  });
  test("개업하는 집에는 생신을 붙이지 않는다", () => {
    expect(planTitle({ to: "개업하는 집", when: { kind: "lunar", month: 3, day: 15 } })).toBe("개업하는 집 선물");
  });
  test("ㄹ 받침 뒤에는 로를 쓴다", () => {
    expect([josa("샤넬", "으로", "로"), josa("Chanel", "으로", "로"), josa("정관장", "으로", "로"), josa("샤넬", "을", "를")]).toEqual(["샤넬로", "Chanel로", "정관장으로", "샤넬을"]);
  });
});

describe("GenRank.com 답이 덜 왔거나 모양이 다를 때", () => {
  let hour = 0;
  beforeEach(() => {
    vi.setSystemTime(Date.UTC(2027, 0, 4) + ++hour * 7_200_000);
    vi.stubEnv("GENRANK_API_KEY", "grk_test");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const serve = (body: unknown) => vi.stubGlobal("fetch", vi.fn(async (url: URL) => new Response(JSON.stringify(url.pathname.endsWith("/runs") ? runs : body))));
  const code = (p: Promise<unknown>) => p.then(() => null, (e: { code?: string }) => e.code);
  const full = () => GIFT_SLUGS.map((slug) => ({ ...results(), question: { ...results().question, slug } }));
  /** 순위 칸의 이름이 바뀐 답 */
  const renamed = (r: ReturnType<typeof results>) => ({ ...r, responses: r.responses.map((a) => ({ ...a, entities: a.entities.map(({ rank, ...e }) => ({ ...e, position: rank })) })) });

  test("받지 못한 질문은 없는 선물이 아니라 받지 못한 것으로 알린다", async () => {
    serve({ results: full().filter((r) => r.question.slug !== "food-wine-best-wine-gift"), missing: [] });
    expect(((await (await names()).json()) as { late?: string[] }).late).toEqual(["와인 술"]);
  });
  test("순위 칸이 없는 답은 '맨 먼저 말한 곳 없음'이 아니라 받지 못한 답이다", async () => {
    serve({ results: full().map(renamed), missing: [] });
    expect(await code(giftBook())).toBe("NO_ANSWER");
  });
  test("몇 개만 순위 칸이 없으면 그 질문만 받지 못한 것으로 둔다", async () => {
    serve({ results: full().map((r, i) => (i < 2 ? renamed(r) : r)), missing: [] });
    expect((await giftBook()).questions).toHaveLength(18);
  });
  test("말했는지 적는 칸이 없는 기록은 0주라고 하지 않고 비운다", async () => {
    serve({ points: history().points.map(({ mentioned, ...p }) => ({ ...p, is_mentioned: mentioned })) });
    expect(await trailsOf("products-best-general-2", WEEK)).toBeNull();
  });
  test("그 이름의 줄이 없는 주는 0곳으로 세지 않는다", () => {
    const raw = history();
    const gone = { points: raw.points.filter((p) => !(p.entity_id === "id-홍삼나라" && p.week_start === "2026-12-06")) };
    expect(toTrails(gone)["id-홍삼나라"]!.map((c) => `${c.said}/${c.asked}`)).toEqual(["8/8", "8/8", "8/8", "8/8", "8/8", "6/6", "6/6"]);
  });
  test("한 답에 같은 이름이 두 번 적혔으면 앞선 순위로 본다", () => {
    const raw = results();
    for (const r of raw.responses) r.entities = [{ id: "x", slug: "x", name: "정관장", rank: 4, role: "answer" }, { id: "y", slug: "y", name: "풀리오", rank: 2, role: "answer" }, { id: "x", slug: "x", name: "정관장", rank: 1, role: "answer" }];
    expect(toQuestion(raw).gifts.find((g) => g.name === "정관장")!.said.map((s) => s.rank)).toEqual([1, 1, 1, 1, 1, 1]);
  });
  test("참고 링크가 비어 와도 그 주 전체를 잃지 않는다", () => {
    const raw = bulk().results.map((r) => ({ ...r, responses: r.responses.map((a) => ({ ...a, citations: null })) }));
    expect(toBook(WEEK, raw).questions).toHaveLength(4);
  });
  test("쉬라는 시간이 날짜로 와도 지킨다", async () => {
    const fetched = vi.fn(async () => new Response("{}", { status: 429, headers: { "retry-after": new Date(Date.now() + 600_000).toUTCString() } }));
    vi.stubGlobal("fetch", fetched);
    await code(giftBook());
    const before = fetched.mock.calls.length;
    vi.setSystemTime(Date.now() + 61_000);
    await code(giftBook());
    expect(fetched).toHaveBeenCalledTimes(before);
  });
});
