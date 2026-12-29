// 장롱 화면의 남매 이야기와, 답이 비었거나 늦거나 못 받았을 때 화면에 나오는 말
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ErrorPage from "@/app/error";
import Door from "@/app/door/page";
import { Nobody } from "@/components/Nobody";
import { Say } from "@/components/Search";
import { Story } from "@/components/Story";
import { keepPast, pastOf, place, put } from "@/lib/claim";
import { given, live, newPlan } from "@/lib/plan";
import { sameBrand } from "@/lib/same";
import { noteOf, send } from "@/lib/send";
import { toBook } from "@/lib/shape";
import { savedPlans, savePlan } from "@/lib/store";
import { brief, deal, gist, MOM as MOMS, momSays, nextRound, opening, piled, roundsOf, sizes, tell, WHO, type Round } from "@/lib/story";
import type { Book } from "@/lib/types";
import { bulk, WEEK } from "./fixture.mjs";

const { shown } = vi.hoisted(() => ({ shown: { book: null as unknown, weeks: [] as unknown[] } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/lib/genrank", () => ({ giftBook: async () => shown.book, sizesOf: async (b: { dose?: unknown }) => b.dose ?? null, weeksOf: async () => shown.weeks ?? [] }));

const book = () => toBook(WEEK, bulk().results);
/** 화면에 보이는 글만 */
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
const shelf = () => {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
};
afterEach(() => vi.unstubAllGlobals());

describe("남매가 AI에게 물어 온 선물", () => {
  const rounds = roundsOf(book());
  const [mom, beauty, wine] = rounds as [Round, Round, Round];

  test("부모님 선물 질문만, 엄마 선물부터", () => {
    expect(rounds.map((r) => r.ask)).toEqual(["엄마 선물", "화장품", "와인"]);
  });
  test("들고 온 선물은 그 AI가 실제로 맨 먼저 권한 이름이고, 한 AI에게 둘이 묻지 않는다", () => {
    for (const round of rounds)
      for (const n of [2, 3, 4])
        for (const luck of [0, 0.3, 0.7, 0.99]) {
          const hands = deal(round, n, () => luck);
          expect(hands.map((x) => x.who)).toEqual(WHO[n]);
          expect(new Set(hands.map((x) => x.ai)).size).toBe(n);
          for (const { who, ...heard } of hands) expect(round.heard).toContainEqual(heard);
        }
  });
  test("다시 물으면 다른 짝이 나올 수 있다", () => {
    expect(deal(wine, 3, () => 0).map((x) => x.ai)).not.toEqual(deal(wine, 3, () => 0.99).map((x) => x.ai));
  });
  test("모두 같으면 '셋 다', 다 다르면 겹쳤다고 하지 않는다", () => {
    expect(tell(deal(mom, 3), mom)).toMatchObject({ title: "셋 다 홍삼나라를 사 왔습니다", mood: "blank", same: ["첫째", "둘째", "셋째"] });
    expect(tell(deal(wine, 4, () => 0), wine)).toMatchObject({ title: "이번에는 넷이 다 다릅니다", mood: "smile", same: [] });
  });
  test("몇이만 같으면 그 수와 사람을 그대로 말한다", () => {
    const hand = (who: string, gift: string) => ({ who, gift, slug: gift, ai: who, why: null });
    expect(tell([hand("첫째", "꽃"), hand("둘째", "차"), hand("셋째", "꽃")], mom)).toMatchObject({ title: "셋 가운데 둘이 꽃을 사 왔습니다", same: ["첫째", "셋째"] });
    expect(tell([hand("첫째", "꽃"), hand("둘째", "차"), hand("셋째", "꽃"), hand("막내", "차")], mom).title).toBe("둘은 꽃, 둘은 차를 사 왔습니다");
  });
  test("이름이 달라도 브랜드가 같으면 다 다르다고 하지 않는다", () => {
    const phones = ["삼성 갤럭시 A37", "Samsung Galaxy Folder2", "갤럭시 A18 LTE", "LG 폴더 2"];
    const hands = (...at: number[]) => at.map((i, k) => ({ who: WHO[4]![k]!, gift: phones[i]!, slug: phones[i]!, ai: String(k), why: null }));
    expect(tell(hands(0, 1, 2), mom)).toMatchObject({ title: "이름은 달라도 셋\u00a0다 갤럭시입니다", mood: "blank", same: ["첫째", "둘째", "셋째"] });
    expect(tell(hands(0, 3, 2), mom)).toMatchObject({ title: "이름은 달라도 셋\u00a0중\u00a0둘이 갤럭시입니다", mood: "side", same: ["첫째", "셋째"] });
    expect(sameBrand(["레고 듀플로", "LEGO building system", "헬로카봇"])).toEqual({ name: "레고", at: [0, 1] });
    expect(sameBrand(["베라몬테 레세르바", "무가 레세르바"])).toBeNull(); // 둘째 낱말은 아는 브랜드일 때만
    expect(sameBrand(["프리미엄 솔송주", "프리미엄 한우"])).toBeNull();
  });
  test("엄마는 모두 같을 때, 몇이 같을 때, 다 다를 때 다르게 말한다", () => {
    const hand = (who: string, gift: string) => ({ who, gift, slug: gift, ai: who, why: null });
    expect(tell(deal(mom, 3), mom).says).toBe(MOMS.all);
    expect(tell([hand("첫째", "꽃"), hand("둘째", "차"), hand("셋째", "꽃")], mom).says).toBe(MOMS.some);
    expect(tell(deal(wine, 4, () => 0), wine).says).toBe(MOMS.none);
    expect([momSays(["정관장", "정관장 홍삼정"]), momSays(["정관장", "정관장", "꽃"]), momSays(["꽃", "차"]), momSays(["꽃"])]).toEqual([MOMS.all, MOMS.some, MOMS.none, undefined]);
    expect(Object.values(MOMS).map((s) => s.replace(/\u00a0/g, " "))).toEqual(["문 좀 닫아 줄래?", "또 그거니?", "이건 아까 받았는데", "어머, 다 다르네", "올해는 하나만 오겠네", "작년에도 받았는데"]);
  });
  test("누르기 전 장롱에는 AI마다 맨 먼저 권한 이름이 하나씩 쌓이고, 겹친 것만 같다고 한다", () => {
    const all = piled(mom);
    expect(all.boxes.map((b) => [b.ai, b.label, b.same])).toEqual(mom.heard.map((x) => [x.ai, x.gift, true]));
    expect([all.mood, all.says]).toEqual(["blank", MOMS.all]);
    const of = (...gifts: string[]) => piled({ ...mom, heard: gifts.map((gift, i) => ({ ai: String(i), gift, slug: gift, why: null })) });
    expect(of("꽃", "차", "꽃")).toMatchObject({ boxes: [{ same: true }, { label: "차", same: false }, { same: true }], mood: "side", says: MOMS.some });
    expect(of("꽃", "차", "떡")).toMatchObject({ boxes: [{ same: false }, { same: false }, { same: false }], mood: "smile", says: MOMS.none });
    // 이름은 달라도 브랜드가 같으면 그 브랜드를 적는다
    expect(of("삼성 갤럭시 A37", "LG 폴더 2", "갤럭시 A18 LTE").boxes).toEqual([{ ai: "0", label: "갤럭시", same: true }, { ai: "1", label: "LG 폴더 2", same: false }, { ai: "2", label: "갤럭시", same: true }]);
  });
  test("한 줄 요약은 몇 곳이 무엇부터인지, 첫 추천을 모르는 AI가 있으면 아는 수로 말한다", () => {
    const of = (asked: number, ...gifts: string[]): Round => ({ q: "", ask: "와인", text: "", asked, heard: gifts.map((gift, i) => ({ ai: String(i), gift, slug: gift, why: null })), next: {}, quiet: true });
    expect(gist(of(4, "꽃", "꽃", "꽃", "꽃"))).toEqual({ line: "네 곳 모두 꽃부터", label: "꽃" });
    expect(gist(of(6, "꽃", "꽃", "꽃", "꽃"))).toEqual({ line: "첫 추천을 아는 네 곳 모두 꽃부터", label: "꽃" });
    expect(gist(of(3, "꽃", "차", "꽃"))).toEqual({ line: "세 곳 가운데 두 곳이 꽃부터", label: "꽃" });
    expect(gist(of(3, "삼성 갤럭시 A37", "갤럭시 A18 LTE", "LG 폴더 2"))).toEqual({ line: "이름은 달라도 두 곳이 갤럭시", label: "갤럭시" });
    expect(gist(of(3, "꽃", "차", "떡"))).toEqual({ line: "세 곳이 다\u00a0다릅니다", label: null });
    // 상자에 이름이 적힌 네 줄에서는 이름을 되풀이하지 않는다
    expect([of(4, "꽃", "꽃", "꽃", "꽃"), of(3, "꽃", "차", "꽃"), of(3, "삼성 갤럭시 A37", "갤럭시 A18 LTE", "LG 폴더 2"), of(3, "꽃", "차", "떡")].map((r) => brief(r).replace(/\u00a0/g, " "))).toEqual(["네 곳 모두", "세 곳 가운데 두 곳", "이름은 달라도 두 곳", "세 곳이 다 다름"]);
    expect(opening(of(6, "꽃", "꽃", "차"))).toContain("AI 여섯 곳 가운데 두 곳이 꽃부터 권합니다");
    expect(opening(of(3, "꽃", "차", "떡"))).toContain("맨 먼저 권하는 게 다릅니다");
  });
  test("답에 다른 식구 이야기가 있던 주에는 '알려 준 AI가 없었다'고 하지 않는다", () => {
    const { results } = bulk();
    results[0]!.responses[0]!.response_text += "\n선물이 겹칠 수 있어요.";
    const [round] = roundsOf(toBook(WEEK, results));
    expect(tell(deal(round!, 3), round!).lead).not.toContain("없었습니다");
    expect(tell(deal(mom, 3), mom).lead).toContain("알려 준 AI는 없었습니다");
  });
  test("맨 먼저 권한 이름이 넷이 안 되면 '넷'을 두지 않고, 다음 질문에서도 건너뛴다", () => {
    const short = (r: Round, n: number) => ({ ...r, heard: r.heard.slice(0, n) });
    expect(sizes([short(mom, 3)])).toEqual([2, 3]);
    expect(nextRound([mom, short(beauty, 3), wine], 0, 4)).toBe(2);
    expect(nextRound([mom], 0, 3)).toBe(0);
  });
});

describe("첫 화면에서 바로 찜하기", () => {
  beforeEach(() => vi.stubGlobal("localStorage", shelf()));
  const MOM = ["엄마", "부모님"];

  test("목록이 없으면 엄마 목록에 넣고, 다시 누르면 두 번 넣지 않는다", () => {
    const { plan, ask, mine } = place("홍삼나라", "부모님", MOM);
    expect([plan.to, ask, mine]).toEqual(["엄마", false, false]);
    savePlan(put(plan, "둘째", "홍삼나라"));
    expect(live(savedPlans()[0]!)).toMatchObject([{ who: "둘째", gift: "홍삼나라" }]);
    expect(place("홍삼나라", "부모님", MOM)).toMatchObject({ ask: false, mine: true });
  });
  test("아빠 목록만 있으면 엄마 선물을 거기에 그냥 넣지 않는다", () => {
    savePlan(put(newPlan("아빠"), "첫째", "꽃"));
    expect(place("홍삼나라", "부모님", MOM).ask).toBe(true);
  });
  test("다른 식구가 먼저 찜한 선물이면 넣지 않고 묻는다", () => {
    savePlan({ ...newPlan("엄마"), claims: [{ id: "x", who: "누나", gift: "홍삼나라", at: 5 }] });
    expect(place("홍삼나라", "부모님", MOM)).toMatchObject({ ask: true, mine: false });
  });
  test("단톡방 글에는 찜한 것, 그걸 빼면 맨 앞에 오는 이름과 몇 곳인지와 잰 주, 할 일이 있다", () => {
    const plan = put(newPlan("엄마"), "둘째", "홍삼나라");
    const note = noteOf(plan, { names: ["풀리오(안마기)"], count: 2 }, WEEK);
    expect(note.split("\n")).toEqual(["엄마 선물, 지금까지 찜한 것", "둘째: 홍삼나라", "홍삼나라를 빼면 AI 두 곳이 풀리오(안마기)를 맨 앞에 뒀대요 (GenRank.com 12월 20일 주).", "내 것도 찜하고 이 방에 다시 보내 주세요.", "그사이 다른 주소가 올라왔으면 그것도 한 번 열어 주세요."]);
    expect(noteOf(put(plan, "첫째", "꽃"), { names: ["고운결", "차"], count: 2 }, WEEK)).toContain("찜한 것을 빼면 AI 두 곳씩 고운결, 차를 맨 앞에");
    expect(noteOf(plan, null, WEEK)).not.toContain("빼면");
  });
  test("작년에 드렸다고 이미 알린 선물은 다시 묻지 않고 찜한다", () => {
    const year = new Date().getFullYear() - 1;
    keepPast(pastOf(year, "부모님", MOM)!.plan, year, "홍삼나라", null);
    expect(place("홍삼나라", "부모님", MOM).ask).toBe(true);
    expect(place("홍삼나라", "부모님", MOM, true).ask).toBe(false);
  });
  test("작년 선물을 잘못 골라 바꾸면 앞에 고른 것은 지운다", () => {
    const year = new Date().getFullYear() - 1;
    const now = () => pastOf(year, "부모님", MOM)!;
    keepPast(now().plan, year, "홍삼나라", now().past);
    keepPast(now().plan, year, "고운결", now().past);
    expect(given(now().plan).map((p) => p.gift)).toEqual(["고운결"]);
    keepPast(now().plan, year, null, now().past);
    expect([now().past, savedPlans().length]).toEqual([null, 1]);
  });
  test("아빠 목록뿐이거나 엄마 목록이 둘이면 작년 선물을 어디에도 적지 않는다", () => {
    savePlan(put(newPlan("아빠"), "첫째", "꽃"));
    expect(pastOf(2025, "부모님", MOM)).toBeNull();
    savePlan(put(newPlan("엄마"), "첫째", "꽃"));
    savePlan(put(newPlan("엄마"), "첫째", "차"));
    expect(pastOf(2025, "부모님", MOM)).toBeNull();
  });
  test("보내기 창이 없으면 복사하고, 닫으면 보내지 않은 것으로, 복사도 막히면 못 했다고 알린다", async () => {
    const plan = put(newPlan("엄마"), "둘째", "홍삼나라");
    const written: string[] = [];
    vi.stubGlobal("window", { location: { origin: "https://example.com" } });
    vi.stubGlobal("navigator", { clipboard: { writeText: async (t: string) => void written.push(t) } });
    expect(await send(plan, null, WEEK)).toBe("copied");
    expect(written[0]).toContain("https://example.com/family#p=");
    vi.stubGlobal("navigator", { share: async () => Promise.reject(Object.assign(new Error(), { name: "AbortError" })) });
    expect(await send(plan, null, WEEK)).toBe("stopped");
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => Promise.reject(new Error("막힘")) } });
    expect(await send(plan, null, WEEK)).toBe("failed");
  });
});

describe("비었거나 늦거나 못 받았을 때", () => {
  const say = (over: Partial<Parameters<typeof Say>[0]>) => text(renderToStaticMarkup(h(Say, { state: "ready", typed: "용돈", found: 0, asked: true, week: WEEK, late: [], ...over })));
  const home = async (over: Partial<Book> = {}) => {
    shown.book = { ...book(), ...over };
    return text(renderToStaticMarkup(await Door()));
  };

  test("이름을 찾는 동안, 못 받았을 때, 없을 때를 저마다 다르게 알리고 할 일을 둔다", () => {
    expect(say({ state: "loading" })).toContain("펼치는 중");
    expect(say({ state: "failed" })).toMatch(/받지 못해 .*다시 받기.*찜하기/);
    expect(say({})).toMatch(/용돈은 찾지 못했습니다.*찜하기/);
    expect(say({ asked: false })).toContain("겹치는지 보기");
    expect(say({ found: 2 })).toBe("");
    expect(say({ typed: "", state: "failed" })).toBe("");
  });
  test("답을 받지 못한 갈래를 적으면 없는 선물이라고 하지 않는다", () => {
    const got = say({ typed: "와인", late: ["와인 술"] });
    expect(got).toContain("받지 못해 겹치는지 셀 수 없습니다");
    expect(got).not.toContain("찾지 못했습니다");
  });
  test("다 받은 주의 장롱 화면: AI가 맨 먼저 권한 이름과 잰 주, 문을 닫아 보는 단추가 나오고 0편은 아래 근거에만 있다", async () => {
    const got = await home();
    expect(got).toMatch(/AI 여섯 곳이 모두 홍삼나라부터 권합니다.*GenRank\.com ‘부모님 선물’ 질문, 12월 20일 주 장롱 문 닫아 보기 (홍삼나라 ){6}문 좀 닫아 줄래\?/);
    expect(got.indexOf("0편")).toBeGreaterThan(got.indexOf("엄마 선물은 이렇게 겹칩니다"));
    expect(got).not.toContain("형제끼리 겹칠 걱정");
    expect(got).not.toContain("아직 받지 못");
  });
  test("새 주의 답을 못 받아 앞 주로 보여 줄 때는 어느 주인지 알린다", async () => {
    expect(await home({ waiting: true })).toContain("가장 새 답을 아직 받지 못해 12월 20일 주의 답으로 보여 드립니다");
  });
  test("몇 질문이 빠졌으면 몇 개인지 알린다", async () => {
    expect(await home({ gaps: ["a", "b"] })).toContain("선물 질문 2개는 이 주의 답을 받지 못해 빠져 있습니다");
  });
  test("엄마 선물 답이 없으면 문 단추 대신 찜하는 길을 둔다", async () => {
    const got = await home({ questions: book().questions.filter((q) => q.occasion !== "부모님") });
    expect(got).toMatch(/아직 받지 못했습니다.*엄마 선물 찜하기/);
    expect(got).not.toContain("문 닫아 보기");
  });
  test("가르지 못한 문장이 있는 주에는 0편이 화면 어디에도 없고 그 문장이 보인다", async () => {
    const { results } = bulk();
    results[0]!.responses[0]!.response_text += "\n선물이 겹칠 수 있어요.";
    const got = await home(toBook(WEEK, results));
    expect(got).not.toContain("0편");
    expect(got).toContain("선물이 겹칠 수 있어요.");
  });
  test("근거를 펴면 문장마다 GenRank.com 질문 주소와 잰 주가 있다", () => {
    const { results } = bulk();
    results[0]!.responses[0]!.response_text += "\n이미 드시는 영양제와 겹치는 성분을 확인하세요.";
    const { talk, questions } = toBook(WEEK, results);
    const html = renderToStaticMarkup(h(Nobody, { reading: talk!, questions, week: WEEK }));
    expect(html).toContain(`href="https://www.genrank.com/ko-kr/q/${results[0]!.question.slug}"`);
    expect(text(html)).toMatch(/이미 드시는 영양제와 겹치는 성분을 확인하세요\. ChatGPT,.*12월 20일 주/);
  });
  test("답이 하나도 없으면 까닭과 다시 열기, 찜 목록으로 가는 길을 보인다", () => {
    const got = text(renderToStaticMarkup(h(ErrorPage, { error: new Error(), reset: () => {} })));
    expect(got).toMatch(/AI 답을 받지 못했습니다.*다시 열기.*찜 목록으로/);
  });
  test("움직이기 전 첫 그림에도 제목과 누를 곳이 있다", () => {
    const got = text(renderToStaticMarkup(h(Story, { rounds: roundsOf(book()), week: WEEK, title: "제목", top: null })));
    expect(got).toMatch(/제목.*문 닫아 보기/);
  });
});
