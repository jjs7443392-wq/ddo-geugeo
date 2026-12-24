import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { GET as names } from "@/app/names/route";
import { find, search, toIndex } from "@/lib/find";
import { giftBook, trailsOf } from "@/lib/genrank";
import { hitsOf, toTopics } from "@/lib/odds";
import { GIFT_SLUGS } from "@/lib/questions";
import { aiLabel, occasionOf, plain, reasonFor, toBook, toQuestion, toTrails } from "@/lib/shape";
import { giftVerdict, homeTitle, questionVerdict, topic } from "@/lib/verdict";
import { bulk, history, results, runs, WEEK } from "./fixture.mjs";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const serve = (over: Record<string, () => Response> = {}) =>
  vi.fn(async (url: URL) => {
    for (const [end, make] of Object.entries(over)) if (url.pathname.endsWith(end)) return make();
    if (url.pathname.endsWith("/runs")) return answer(runs);
    if (url.pathname.endsWith("/history")) return answer(history());
    return answer(bulk((url.searchParams.get("slugs") ?? "").split(",")));
  });

// 받은 답을 잠깐 돌려쓰고 한도를 넘으면 쉬므로, 시험마다 한 시간씩 건너뛴다. 27일 주는 아직이고 20일 주의 답이 오는 월요일부터
let hour = 0;
beforeEach(() => {
  vi.setSystemTime(Date.UTC(2026, 11, 28) + ++hour * 3_600_000);
  vi.stubEnv("GENRANK_API_KEY", "grk_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("답을 화면 모양으로", () => {
  const book = toBook(WEEK, bulk().results);
  const parents = book.questions.find((q) => q.slug === "products-best-general-2")!;

  test("말한 AI가 많은 순서로 세우고, 모두가 같은 이름부터 말한 질문을 앞에 둔다", () => {
    expect(parents.gifts[0]).toMatchObject({ name: "홍삼나라" });
    expect(parents.gifts[0]!.said).toHaveLength(6);
    expect(book.questions[0]!.gifts[0]!.said).toHaveLength(6);
  });
  test("답이 비었던 AI는 세지 않는다", () => {
    expect(toQuestion(results("beauty-best-general-4")).ais).toHaveLength(5);
  });
  test("답은 했는데 이름이 기록되지 않은 AI는 세지 않는 대신 밝힌다", () => {
    const raw = results("plants-best-general-2");
    raw.responses[0]!.entities = [];
    const q = toQuestion(raw);
    expect(q.ais).toHaveLength(5);
    expect(q.silent).toEqual(["ChatGPT"]);
    expect(questionVerdict(q).lead).toContain("이름이 기록된 AI 5곳이 모두");
  });
  test("부모님 질문이 아니면 첫 화면에서 엄마 선물의 답이라고 하지 않는다", () => {
    expect(homeTitle(toQuestion(results("plants-best-general-2")))).not.toContain("돈나무");
  });
  test("위험한 출처 주소는 버린다", () => {
    expect(JSON.stringify(parents)).not.toContain("javascript:");
  });
  test("서비스 이름은 사람들이 부르는 말로, 모르는 것은 그대로", () => {
    expect(aiLabel("openai/gpt-9", "GPT-9")).toBe("ChatGPT");
    expect(aiLabel("serpapi/naver-ai-mode", "Naver AI Tab")).toBe("네이버 AI 탭");
    expect(aiLabel("svc/unknown", "바바 AI")).toBe("바바 AI");
  });
  test("질문 글로 어떤 자리의 선물인지 나눈다", () => {
    expect(occasionOf("개업 선물로 좋은 식물 추천해 줘")).toBe("개업");
    expect(occasionOf("어린이날 선물로 인기 있는 장난감 추천해 줘")).toBe("아이");
    expect(occasionOf("선물하기 좋은 펜과 필기구는?")).toBe("누구에게나");
  });
  test("주마다 잰 AI 수가 달라도 분모를 맞춰 센다", () => {
    const counts = toTrails(history())["id-홍삼나라"]!;
    expect(counts.map((c) => `${c.said}/${c.asked}`)).toEqual(["8/8", "8/8", "8/8", "8/8", "8/8", "6/6", "6/6", "6/6"]);
  });
});

describe("AI가 댄 이유", () => {
  test("이름표를 떼고 온전한 문장만 옮긴다", () => {
    expect(reasonFor("1. **금전수** — 관리에 손이 많이 가지 않아 초보자도 키우기 쉬워요.", "금전수")).toBe("관리에 손이 많이 가지 않아 초보자도 키우기 쉬워요.");
  });
  test("표에서는 그 이름 줄의 설명 칸", () => {
    expect(reasonFor("| 금전수 | 돈 | 물을 자주 주지 않아도 잘 자라 키우기 쉽습니다. |", "금전수")).toBe("물을 자주 주지 않아도 잘 자라 키우기 쉽습니다.");
  });
  test("제목 조각이나 다른 선물 이야기면 비워 둔다", () => {
    expect(reasonFor("금전수 (돈나무)", "금전수")).toBeNull();
    expect(reasonFor("이름처럼 좋은 일이 가득하고, 금전수보다 부드러운 분위기라 잘 어울립니다.", "금전수")).toBeNull();
    expect(reasonFor(null, "금전수")).toBeNull();
  });
});

describe("하는 말", () => {
  const of = (slug: string, i = 0) => {
    const q = toQuestion(results(slug));
    return { q, v: giftVerdict(q.gifts[i]!, q) };
  };
  test("모두 맨 먼저 말하면 또 그거", () => {
    expect(of("plants-best-general-2").v).toMatchObject({ title: "돈나무, 또 그거입니다", mood: "blank" });
    expect(of("plants-best-general-2").v.lead).toContain("모두 이것부터");
  });
  test("한 곳만 말하면 덜 겹친다", () => {
    const { v } = of("plants-best-general-2", 1);
    expect(v.title).toBe("잎새란, 덜 겹칩니다");
    expect(v.lead).toContain("ChatGPT만");
  });
  test("맨 먼저 권한 이름은 달라도 브랜드가 같으면 겹친다고 한다", () => {
    expect(questionVerdict(toQuestion(results("food-wine-best-wine-gift")))).toMatchObject({ title: "이름은 달라도 언덕 와인이 겹칩니다", mood: "side" });
  });
  test("질문을 짧게 줄인다", () => {
    expect(topic("부모님 선물로 인기 있는 브랜드 추천해 줘")).toBe("부모님 선물로 인기 있는 브랜드");
    expect(topic("선물용으로 가장 좋은 초콜릿은?")).toBe("선물용으로 가장 좋은 초콜릿");
  });
});

describe("이름 찾기", () => {
  const index = toIndex(toBook(WEEK, bulk().results));
  test("찾은 이름에 적힌 수와 출처는 눌러서 열리는 화면의 것과 같다", () => {
    const book = toBook(WEEK, bulk().results);
    for (const e of toIndex(book)) {
      const { q, gift } = hitsOf(book, e.slug)[0]!;
      expect([e.q, e.said, e.asked]).toEqual([q.slug, gift.said.length, q.ais.length]);
    }
  });
  test("앞부분만 적어도, 더 길게 적어도 찾는다", () => {
    expect(find(index, "홍삼")[0]?.name).toBe("홍삼나라");
    expect(find(index, "홍삼나라 진액 세트")[0]?.name).toBe("홍삼나라");
    expect(find(index, "와인").length).toBeGreaterThan(3);
  });
  test("와인처럼 갈래를 적으면 그걸 물은 질문부터, 이름이 똑같으면 그 선물부터", () => {
    const topics = toTopics(toBook(WEEK, bulk().results), index);
    expect(search(index, topics, "와인")[0]).toMatchObject({ kind: "topic", topic: { slug: "food-wine-best-wine-gift" } });
    expect(search(index, topics, "안마").map((h) => (h.kind === "gift" ? h.entry.name : h.topic.slug))).toContain("따숨안마");
    expect(search(index, topics, "홍삼나라")[0]).toMatchObject({ kind: "gift", entry: { name: "홍삼나라" } });
    expect(search(index, topics, "용돈")).toEqual([]);
  });
  test("없는 이름은 없다고 한다", () => {
    expect(find(index, "용돈")).toEqual([]);
    expect(find(index, "  ")).toEqual([]);
  });
  test("괄호 속 말로도 찾는다", () => {
    expect(find(index, "특별판")[0]?.name).toBe("언덕 와인 (특별판)");
    expect(plain("언덕 와인 (특별판)")).toBe("언덕 와인");
  });
});

describe("GenRank.com 읽기", () => {
  /** 이름 목록을 받지 못한 까닭. 받았으면 null */
  const failed = () => names().then(() => null, (e: { code?: string }) => e.code ?? String(e));
  test("끝난 주만 쓰고, 질문 스무 개를 한 번에 읽고, 키는 헤더로만 보낸다", async () => {
    const fetched = serve();
    vi.stubGlobal("fetch", fetched);
    const res = await names();
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).toContain("홍삼나라");
    expect(text).not.toContain("grk_test");
    // 끝난 주 한 번, 답 한 번, 드린 선물이 몇 주나 나왔는지 볼 두 질문의 기록
    const asked = fetched.mock.calls.map(([url]) => url.pathname);
    expect(asked).toHaveLength(4);
    expect(asked.filter((p) => p.endsWith("/results"))).toHaveLength(1);
    expect(asked.filter((p) => p.endsWith("/history"))).toHaveLength(2);
    for (const [url] of fetched.mock.calls) {
      expect(url.searchParams.get("language")).toBe("ko");
      expect(url.href).not.toContain("grk_test");
    }
    expect((await giftBook()).week).toBe(WEEK);
  });
  test.each([
    [429, "QUOTA_EXCEEDED"],
    [401, "UNAUTHORIZED"],
    [503, "UNAVAILABLE"],
  ])("GenRank가 %i이면 %s를 던져, 실패가 한 시간 저장되지 않게 한다", async (status, code) => {
    vi.stubGlobal("fetch", serve({ "/results": () => answer({ code }, status) }));
    expect(await failed()).toBe(code);
  });
  test("한도를 넘으면 알려 준 시간 동안 다시 부르지 않는다", async () => {
    const over = () => new Response(JSON.stringify({ code: "RATE_LIMITED" }), { status: 429, headers: { "retry-after": "30" } });
    const fetched = serve({ "/results": over });
    vi.stubGlobal("fetch", fetched);
    await failed();
    await failed();
    expect(fetched).toHaveBeenCalledTimes(2); // 끝난 주 한 번, 답 한 번
    vi.setSystemTime(Date.now() + 31_000);
    await failed();
    expect(fetched).toHaveBeenCalledTimes(4);
  });
  test("끝난 주를 못 물어도 달력으로 짚어 답을 찾는다", async () => {
    vi.stubGlobal("fetch", serve({ "/runs": () => answer({ code: "BROKEN" }, 500) }));
    expect((await giftBook()).week).toBe(WEEK);
  });
  test("앞 주를 찾는 동안 같은 답을 거듭 받지 않는다", async () => {
    const fetched = serve({ "/runs": () => answer({ code: "BROKEN" }, 500), "/results": () => answer({ ...bulk(), results: bulk().results.map((r) => ({ ...r, week_start: "2020-01-05" })) }) });
    vi.stubGlobal("fetch", fetched);
    await failed();
    expect(fetched.mock.calls.filter(([url]) => url.pathname.endsWith("/results"))).toHaveLength(1);
  });
  test("이번 주 답이 몇 개뿐이고 나머지가 다른 주의 것이면 쓰지 않는다", async () => {
    const mixed = GIFT_SLUGS.map((slug, i) => ({ ...results(), question: { ...results().question, slug }, week_start: i ? "2026-12-13" : WEEK }));
    vi.stubGlobal("fetch", serve({ "/runs": () => answer({ runs: [{ week_start: WEEK, status: "completed" }] }), "/results": () => answer({ results: mixed }) }));
    expect(await failed()).toBe("INCOMPLETE");
  });
  test("긴 쉬는 시간을 나중에 온 짧은 것이 줄이지 않는다", async () => {
    const busy = (status: number, seconds: string) => new Response("{}", { status, headers: { "retry-after": seconds } });
    const fetched = serve({ "/history": () => busy(429, "600"), "/results": () => busy(503, "5") });
    vi.stubGlobal("fetch", fetched);
    await Promise.all([trailsOf("products-best-general-2", WEEK), failed()]);
    const before = fetched.mock.calls.length;
    vi.setSystemTime(Date.now() + 60_000);
    await failed();
    expect(fetched).toHaveBeenCalledTimes(before);
  });
  test("까닭 없이 많이 빠진 답은 쓰지 않는다", async () => {
    vi.stubGlobal("fetch", serve({ "/results": () => answer({ ...bulk(), missing: [] }) }));
    expect(await failed()).toBe("INCOMPLETE");
  });
  test("다른 주의 답이 섞이면 쓰지 않는다", async () => {
    vi.stubGlobal("fetch", serve({ "/results": () => answer({ ...bulk(), results: bulk().results.map((r) => ({ ...r, week_start: "2026-11-01" })) }) }));
    expect(await failed()).toBe("NO_ANSWER");
  });
  test("연결이 끊기거나 키가 없으면 부르지 않고 알린다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("끊김"))));
    expect(await failed()).toBe("UNREACHABLE");
    vi.setSystemTime(Date.now() + 6_000);
    vi.stubEnv("GENRANK_API_KEY", "");
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    expect(await failed()).toBe("NO_KEY");
    expect(fetched).not.toHaveBeenCalled();
  });
  test("지난 기록을 못 읽어도 화면은 멈추지 않는다", async () => {
    vi.stubGlobal("fetch", serve({ "/history": () => answer({ code: "UNAVAILABLE" }, 503) }));
    expect(await trailsOf("products-best-general-2", WEEK)).toBeNull();
  });
});
