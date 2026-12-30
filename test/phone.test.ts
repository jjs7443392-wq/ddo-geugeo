import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { Sizes } from "@/components/Sizes";
import { Play } from "@/components/play";
import { GIFT_SLUGS, HEALTH, PARENTS } from "@/lib/questions";
import { askBox, boxFrom, codeOfBox, isGuess, tomorrowLine } from "@/lib/shake";
import { toBook, type RawResults } from "@/lib/shape";
import { genrankQuestion } from "@/lib/words";
import saved from "@/lib/past.json";
import { results, WEEK } from "./fixture.mjs";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/lib/genrank", () => ({
  // 첫 HTML의 짝만 시험하는 가짜 응답. 실제 질문의 답으로 쓰지 않는다.
  giftBook: async () => toBook(WEEK, GIFT_SLUGS.map((slug) => ({
    ...results(), question: { ...results().question, slug, text: slug + " 추천해 줘" },
  })) as RawResults[]),
  weeksOf: async () => Object.values(saved.weeks).slice(-9),
  sizesOf: async () => null,
}));
afterEach(() => vi.unstubAllGlobals());

test("첫 줄과 인용문, 다른 선물, 질문별 합계에 실제로 누를 수 있는 원래 질문과 주가 있다", async () => {
  const html = renderToStaticMarkup(await Home());
  const parents = genrankQuestion(PARENTS);
  expect(html.match(/<div class="speak".*?<\/div>/s)?.[0]).toContain(parents);
  const quotes = [...html.matchAll(/<q>.*?<\/q>.*?<\/li>/g)];
  expect(quotes.length).toBeGreaterThan(0);
  for (const [row] of quotes) {
    expect(row).toContain(parents);
    expect(row.split("</small>")[1]).toContain(row.match(/\d+월 \d+일 주/)![0]);
  }
  const totals = html.split("질문마다 읽은 답 보기")[1]!.split("</details>")[0]!;
  for (const slug of GIFT_SLUGS) {
    const link = genrankQuestion(slug);
    expect(totals).toContain(link);
    if (slug === PARENTS) continue;
    const row = html.split(`href="/q/${slug}"`)[1]!.split("</li>")[0]!;
    expect(row).toContain(`href="${link}"`);
    expect(row).toContain("질문, 12월 20일 주");
  }
});

test("같은 질문의 두 주를 크기별로 잇고 같은 답만 한 번으로 묶는다", () => {
  const old = saved.packs["2026-12-20"].find(p => p.count === 50)!;
  const current = { slug: HEALTH, count: 30, ai: "Claude", text: "" };
  const html = renderToStaticMarkup(createElement(Sizes, {
    week: "2026-12-27", dose: { read: 1, answers: 1, lines: [], packs: [current, old, old] },
  }));
  expect(html.split(genrankQuestion(HEALTH))).toHaveLength(3);
  expect(html).toMatch(/30포 · Claude 답 .*?12월 27일 주.*50포 · ChatGPT 답 .*?12월 20일 주/);
});

test.each(["denied", "throw", "reject"])("움직임 거절(%s)과 오디오 없음은 서로 가리지 않는다", async (mode) => {
  const requestPermission = vi.fn(() => {
    if (mode === "throw") throw Error();
    return mode === "reject" ? Promise.reject(Error()) : Promise.resolve("denied");
  });
  vi.stubGlobal("window", { DeviceMotionEvent: { requestPermission } });
  const player = Object.create(Play.prototype) as Play;
  expect(await player.allow()).toBe(false);
  expect(await player.allow()).toBe(false);
  // 거절한 답만 기억한다. 누른 것으로 치지 않아 튕긴 때는 다음에 누를 때 다시 묻는다
  expect(requestPermission).toHaveBeenCalledTimes(mode === "denied" ? 1 : 2);
  expect(player.hush).toBe("off");
});

const g = { day: "other", date: "2026-12-20", pack: 30, boxes: 1, eaters: 2 } as const;
test("다시 열 날은 두 분이면 두 포씩, 다 드신 뒤에는 새로 드린 날을 묻는다", () => {
  expect(tomorrowLine(g, g.date)).toContain("오늘 30포, 내일 열면 28포");
  expect(tomorrowLine(g, "2027-01-03")).toContain("오늘 2포, 내일 열면 0포");
  expect(tomorrowLine(g, "2027-01-04")).toContain("새로 드린 날");
});

test("보기 상자에 답을 쓰지 않고 받아서 다시 흔들 수 있다", () => {
  const hash = codeOfBox(g, true);
  expect(isGuess(hash)).toBe(true);
  expect(boxFrom(hash, "2026-12-21")).toEqual(g);
  expect(askBox(g)).toContain("몇 포 남았을까요?");
  expect(askBox(g)).not.toContain("28포");
});
