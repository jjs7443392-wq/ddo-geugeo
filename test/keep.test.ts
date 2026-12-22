// 저장이 되는 곳에서 GenRank.com을 몇 번 부르는지. 던진 것은 저장되지 않는다.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { giftBook } from "@/lib/genrank";
import { GIFT_SLUGS } from "@/lib/questions";
import { bulk } from "./fixture.mjs";

const { shelf } = vi.hoisted(() => ({ shelf: new Map<string, unknown>() }));
vi.mock("next/cache", () => ({
  unstable_cache: (make: (...a: unknown[]) => Promise<unknown>, keys: string[]) => async (...a: unknown[]) => {
    const key = JSON.stringify([keys, a]);
    if (!shelf.has(key)) shelf.set(key, await make(...a));
    return shelf.get(key);
  },
}));

const [OLD, NEW] = ["2026-12-20", "2026-12-27"];
const HOUR = 3_600_000;
let [now, asked] = [Date.UTC(2027, 0, 4), 0];
/** 그 주의 답에서 without개를 뺀다. told면 GenRank.com이 빠졌다고 알려 준 것 */
const serve = (weeks: string[], without: number, told: boolean) =>
  vi.stubGlobal("fetch", async (url: URL) => {
    if (url.pathname.endsWith("/runs")) return Response.json({ runs: weeks.map((week_start) => ({ week_start, status: "completed" })) });
    asked++;
    const slugs = GIFT_SLUGS.slice(without);
    const one = bulk(["products-best-general-2"]).results[0]!;
    return Response.json({ results: slugs.map((slug) => ({ ...one, question: { ...one.question, slug }, week_start: weeks[0]! })), missing: told ? GIFT_SLUGS.slice(0, without) : [] });
  });
/** 한나절 동안 5분에 한 번 화면을 만든다 */
async function halfDay() {
  asked = 0;
  let last = "";
  for (let i = 0; i < 144; i++) {
    vi.setSystemTime((now += HOUR / 12));
    last = await giftBook().then((b) => `${b.week} ${b.questions.length}`, (e: { code: string }) => e.code);
  }
  return { asked, last };
}
beforeEach(() => {
  shelf.clear();
  now += 40 * 24 * HOUR;
  vi.stubEnv("GENRANK_API_KEY", "grk_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("다 온 주의 답은 한 번만 받는다", async () => {
  serve([OLD], 0, true);
  expect(await halfDay()).toEqual({ asked: 1, last: `${OLD} 20` });
});
test("몇 개 빠진 답은 한나절에 한 번만 다시 받는다", async () => {
  serve([OLD], 1, true);
  const { asked, last } = await halfDay();
  expect(last).toBe(`${OLD} 19`);
  expect(asked).toBeLessThanOrEqual(3);
});
test("까닭 없이 많이 빠진 답이 이어져도 화면마다 다시 부르지 않고, 나아지면 세 시간 안에 쓴다", async () => {
  serve([OLD], 6, false);
  const bad = await halfDay();
  expect(bad.last).toBe("INCOMPLETE");
  expect(bad.asked).toBeLessThanOrEqual(6);
  serve([OLD], 0, true);
  expect((await halfDay()).last).toBe(`${OLD} 20`);
});
test("새 주가 많이 빠졌고 앞 주는 받은 적이 없어도 거듭 부르지 않는다", async () => {
  serve([NEW, OLD], 6, true);
  const { asked, last } = await halfDay();
  expect(last).toBe(`${NEW} 14`);
  expect(asked).toBeLessThanOrEqual(3);
});
test("새 주가 많이 빠졌으면 받아 둔 앞 주를 보여 주고, 앞 주는 다시 묻지 않는다", async () => {
  serve([OLD], 1, true);
  await halfDay();
  serve([NEW, OLD], 6, true);
  const { asked, last } = await halfDay();
  expect(last).toBe(`${OLD} 19`);
  expect(asked).toBeLessThanOrEqual(3);
});
