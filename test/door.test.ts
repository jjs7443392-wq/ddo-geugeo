// 장롱 문: 언제 걸리고 언제 닫히는지, 아홉 주를 어떻게 세는지, 식구끼리 무엇을 겹쳤다고 보는지
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Weeks } from "@/components/Weeks";
import { shelfOf } from "@/components/Stage";
import { caught, doorBy, doorLine, pullable, restOf, spare } from "@/lib/door";
import { sizesOf, weeksOf } from "@/lib/genrank";
import { caseList } from "@/lib/odds";
import { blockOf, clashing, newPlan, takenBy, type Plan } from "@/lib/plan";
import { HEALTH } from "@/lib/questions";
import { sample, sizeLine } from "@/lib/shake";
import { toQuestion, type RawResults } from "@/lib/shape";
import { gist, heardIn, piled, type Piled } from "@/lib/story";
import type { Book, Question } from "@/lib/types";
import { questionVerdict } from "@/lib/verdict";
import { tally, weekLine, weekOf, weeksLine, type Week } from "@/lib/weeks";
import { past, results, WEEK } from "./fixture.mjs";

const { shelf } = vi.hoisted(() => ({ shelf: new Map<string, unknown>() }));
vi.mock("next/cache", () => ({
  unstable_cache: (make: (...a: unknown[]) => Promise<unknown>, keys: string[]) => async (...a: unknown[]) => {
    const key = JSON.stringify([keys, a]);
    if (!shelf.has(key)) shelf.set(key, await make(...a));
    return shelf.get(key);
  },
}));

// 여기서는 받는 일을 시험하므로 담아 둔 지난 주를 비운다
vi.mock("@/lib/past.json", () => ({ default: { weeks: {}, packs: {} } }));

const pile = (...labels: string[]): Piled[] => labels.map((label, i) => ({ ai: String(i), label, same: labels.filter((l) => l === label).length > 1 }));
/** AI마다 맨 먼저 권한 이름만 있는 질문 */
const said = (...names: string[]): Question =>
  toQuestion({
    week_start: WEEK,
    question: { slug: "x", text: "부모님 선물 추천해 줘" },
    models: names.map((_, i) => ({ model_id: `ai/${i}`, name: `AI${i}`, weight: 9 - i })),
    responses: names.map((name, i) => ({ model_id: `ai/${i}`, status: "ok" as const, response_text: name, entities: [{ id: name, slug: name, name, rank: 1 }], citations: null })),
  });
const flat = (s: string) => s.replace(/\u00a0/g, " ");

describe("문이 걸리는 까닭", () => {
  test("같은 이름이 둘 이상 남아 있는 동안에만 걸린다", () => {
    const all = pile("꽃", "차", "꽃", "꽃");
    expect(caught(all).map((b) => b.ai)).toEqual(["0", "2", "3"]);
    expect(spare(all).map((b) => b.ai)).toEqual(["2", "3"]);
    expect(caught(all.filter((b) => !spare(all).includes(b)))).toEqual([]);
    expect([caught(pile("꽃", "차")), spare(pile("꽃", "차"))]).toEqual([[], []]);
  });
  test("질문 화면의 문은 첫 추천이 겹치면 걸리고, 잘 안 겹치면 닫히고, 셀 수 없으면 열어 둔다", () => {
    expect(doorBy(6, "blank")).toEqual({ at: "stuck", over: 6 });
    expect(doorBy(1, "smile")?.at).toBe("shut");
    expect([doorBy(0, "side"), doorBy(1, "side")]).toEqual([undefined, undefined]);
  });
  test("괄호 속 설명이나 제품 이름이 달라도 브랜드가 같으면 한 상자로 보고, 하나만 남기면 닫힌다", () => {
    const q = said("정관장 (KGC인삼공사 브랜드)", "정관장 (홍삼)", "정관장 홍삼 제품", "설화수");
    const { boxes } = piled({ heard: heardIn(q) });
    expect(boxes.map((b) => [b.label, b.same])).toEqual([["정관장", true], ["정관장", true], ["정관장", true], ["설화수", false]]);
    const left = boxes.filter((b) => !spare(boxes).includes(b));
    expect([caught(left), left.map((b) => b.label)]).toEqual([[], ["정관장", "설화수"]]);
    expect(flat(doorLine(left, 4))).toBe("정관장을 하나만 남기니 닫힙니다");
    expect(gist({ q: "", ask: "", text: "", asked: 4, heard: heardIn(q), next: {}, quiet: true }).line).toBe("네 곳 가운데 세 곳이 정관장부터");
  });
  test("질문 화면은 이름이 달라도 브랜드가 겹치면 걸리고, 다 다르면 닫히고, 셀 수 없으면 열어 둔다", () => {
    const of = (...names: string[]) => {
      const q = said(...names);
      const v = questionVerdict(q);
      const { boxes, door } = shelfOf(q, v.mood);
      return { title: v.title, at: door?.at, reds: boxes.filter((b) => b.color === "red").length };
    };
    expect(of("삼성 갤럭시 A37", "LG 폴더 2", "갤럭시 A18 LTE", "아이폰 17")).toEqual({ title: "이름은 달라도 갤럭시가 겹칩니다", at: "stuck", reds: 2 });
    expect(of("탬버린즈", "이솝 밤", "탬버린즈 쉘", "탬버린즈 000")).toEqual({ title: "이름은 달라도 탬버린즈가 겹칩니다", at: "stuck", reds: 3 });
    expect(caseList(said("삼성 갤럭시 A37", "LG 폴더 2", "갤럭시 A18 LTE", "아이폰 17"))[1]).toEqual({ n: 3, all: 4, hit: 0, near: 2 });
    expect(of("라미", "제트스트림 0.5mm", "라미 사파리", "파커")).toEqual({ title: "이름은 달라도 라미가 겹칩니다", at: "stuck", reds: 2 });
    expect(of("가나", "다라", "마바", "사아")).toMatchObject({ title: "이 선물은 잘 안 겹칩니다", at: "shut" });
    expect(of("디올 목걸이", "주리에떼")).toMatchObject({ title: "첫 추천이 겹치는지는 셀 수 없습니다", at: undefined });
  });
  test("잇달아 눌러도 이름마다 하나는 남는다", () => {
    const all = pile("꽃", "꽃", "꽃", "차");
    const gone = pullable(all, [], spare(all).map((b) => b.ai));
    expect(gone).toEqual(["1", "2"]);
    expect([pullable(all, gone, ["0"]), pullable(all, [], ["3"]), pullable(all, ["1"], ["0", "2"])]).toEqual([[], [], ["0"]]);
  });
  test("두 이름이 저마다 겹치면 이름마다 하나씩 남긴다", () => {
    const all = pile("꽃", "차", "꽃", "차", "떡");
    expect(all.filter((b) => !spare(all).includes(b)).map((b) => b.label)).toEqual(["꽃", "차", "떡"]);
  });
  test("제목은 남은 상자의 수를 그대로 말한다", () => {
    const six = pile("꽃", "꽃", "꽃", "꽃", "꽃", "꽃");
    const line = (left: Piled[], all: number) => flat(doorLine(left, all));
    expect([line(six, 6), line(six.slice(0, 5), 6), line(six.slice(0, 2), 6), line(six.slice(0, 1), 6)]).toEqual(["여섯 상자가 다 꽃이라 안 닫힙니다", "꽃이 다섯 상자라 안 닫힙니다", "꽃이 두 상자라 안 닫힙니다", "하나만 남기니 닫힙니다"]);
    const mixed = pile("꽃", "차", "꽃", "차", "떡");
    expect(line(mixed.filter((b) => !spare(mixed).includes(b)), 5)).toBe("겹친 상자를 빼니 닫힙니다");
    expect(line(pile("꽃", "차", "떡"), 3)).toBe("겹친 상자가 없어 닫힙니다");
    expect(line(pile("차", "꽃", "차"), 3)).toBe("차가 두 상자라 안 닫힙니다");
  });
  test("겹친 상자가 적을수록 문이 더 닫힌다", () => {
    // 이름만 적힌 첫 화면의 상자는 눈에 띄게, 사람 이름까지 적힌 상자는 글자가 가리지 않게 조금만
    for (const [named, least] of [[false, 4], [true, 2]] as const) {
      const at = [2, 3, 4, 5, 6].map((n) => restOf(n, named));
      expect(at.slice(1).every((v, i) => v - at[i]! >= least)).toBe(true);
      expect([at[0]! > 40, at.at(-1)! < 80]).toEqual([true, true]);
    }
  });
});

describe("아홉 주의 장롱", () => {
  const week = (over: Partial<Week> = {}): Week => ({ week: WEEK, known: 6, top: "꽃", same: 6, all: 20, hit: 20, said: [], blank: [], ...over });
  const ask = (raw: unknown) => toQuestion(raw as RawResults);
  test("한 주의 답에서 셋씩 짝지은 경우와 그 가운데 겹치는 경우를 모두 센다", () => {
    const mom = weekOf(ask(results()), WEEK)!;
    expect(mom).toMatchObject({ week: WEEK, known: 6, top: "홍삼나라", same: 6, all: 20, hit: 20, blank: [] });
    // 화면에서 누구나 다시 셀 수 있게, 센 이름을 AI마다 하나씩 그대로 둔다
    expect([mom.said.length, new Set(mom.said.map((s) => s.ai)).size, new Set(mom.said.map((s) => s.gift))]).toEqual([6, 6, new Set(["홍삼나라"])]);
    // 여섯 가운데 둘(언덕 와인)만 같다: 그 둘이 함께 든 경우는 나머지 넷 가운데 하나를 고르는 4가지
    expect(weekOf(ask(results("food-wine-best-wine-gift")), WEEK)).toMatchObject({ all: 20, hit: 4, same: 2 });
  });
  test("셋이 물을 만큼 답이 없는 주는 세지 않는다", () => {
    const raw = results() as RawResults;
    expect(weekOf(ask({ ...raw, responses: raw.responses.slice(0, 2) }), WEEK)).toBeNull();
  });
  test("아홉 주를 더해 말하고, 한 번도 닫히지 않았거나 늘 닫혔으면 그렇게 말한다", () => {
    const list = [week({ all: 35, hit: 22 }), week(), week({ all: 56, hit: 56 })];
    expect(tally(list)).toEqual({ weeks: 3, all: 111, hit: 98 });
    expect([flat(weeksLine(list)), flat(weeksLine([week()])), flat(weeksLine([week({ hit: 0 })]))]).toEqual(["지난 세 주, 열에 아홉은 문이 안 닫힙니다", "한 주 내내 문이 안 닫혔습니다", "한 주 내내 문이 닫혔습니다"]);
    expect(weekLine(week({ hit: 18, same: 4 }))).toBe("12월 20일 주: AI 여섯 곳 가운데 네 곳이 꽃을 맨 먼저 권해, 셋이 묻는 20가지 가운데 18가지에서 문이 안 닫힙니다");
  });
  test("모인 주가 넷이 안 되면 걸지 않고, 되면 새 주부터 하나씩 건다", () => {
    const draw = (n: number) => renderToStaticMarkup(h(Weeks, { list: Array.from({ length: n }, (_, i) => week({ week: `2026-11-0${i + 1}` })), slug: "x", week: WEEK }));
    expect(draw(3)).toBe("");
    expect(draw(4).match(/<b>11\.\d<\/b>/g)).toEqual(["<b>11.4</b>", "<b>11.3</b>", "<b>11.2</b>", "<b>11.1</b>"]);
  });
  test("처음에는 가장 새 주의 답을 펼쳐 두고, 첫 추천을 모르는 AI는 뺐다고 적는다", () => {
    const list = Array.from({ length: 4 }, (_, i) => week({ week: `2026-11-0${i + 1}`, said: [{ ai: "ChatGPT", gift: `꽃${i + 1}` }], blank: i === 3 ? ["Gemini"] : [] }));
    const html = renderToStaticMarkup(h(Weeks, { list, slug: "x", week: WEEK }));
    expect(html.match(/<div hidden="">/g)).toHaveLength(3);
    expect(html).toMatch(/<div><h3>11월 4일 주에 맨 먼저 권한 이름<\/h3>.*?꽃4.*?Gemini는 맨 먼저 권한 이름이 기록에 없어 뺐습니다/);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  describe("GenRank.com에서 받기", () => {
    const asked: string[] = [];
    const serve = (answer: (week: string) => Response) =>
      vi.stubGlobal("fetch", async (url: URL) => {
        const w = new URL(url).searchParams.get("week")!;
        asked.push(w);
        return answer(w);
      });
    beforeEach(() => {
      shelf.clear();
      asked.length = 0;
      vi.stubEnv("GENRANK_API_KEY", "grk_test");
      vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });
    const SLUG = "products-best-general-2";
    const MOM = toQuestion(results(SLUG) as RawResults);
    const gone = () => Response.json({ code: "NOT_FOUND" }, { status: 404 });

    test("재지 않은 주(404)는 건너뛰고 나머지를 오래된 주부터 돌려준다. 한 번 받은 주는 다시 묻지 않는다", async () => {
      serve((w) => (past(SLUG, w) ? Response.json(past(SLUG, w)) : gone()));
      const got = await weeksOf(MOM, WEEK);
      expect(got.map((w) => w.week)).toEqual(["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", WEEK]);
      expect(asked).toHaveLength(8);
      expect(asked).not.toContain(WEEK);
      await weeksOf(MOM, WEEK);
      expect(asked).toHaveLength(8);
    });
    test("받다가 끊기면 거기까지만 쓰고 멈추고, 다음에는 못 받은 주부터 다시 받는다", async () => {
      let up = false;
      serve((w) => (up || w > "2026-12-01" ? Response.json(past(SLUG, w) ?? {}, { status: past(SLUG, w) ? 200 : 404 }) : Response.json({ code: "RATE_LIMITED" }, { status: 429 })));
      expect((await weeksOf(MOM, WEEK)).map((w) => w.week)).toEqual(["2026-12-06", "2026-12-13", WEEK]);
      expect(asked).toEqual(["2026-12-13", "2026-12-06", "2026-11-29"]);
      up = true;
      asked.length = 0;
      vi.setSystemTime(Date.now() + 61_000);
      expect(await weeksOf(MOM, WEEK)).toHaveLength(8);
      expect(asked).not.toContain("2026-12-06");
    });

    describe("흔들어 볼 상자의 크기", () => {
      // 앞 시험에서 한도를 넘겨 쉬는 시간이 지난 뒤로
      beforeEach(() => void vi.setSystemTime(Date.now() + 600_000));
      const NOW = "2027-01-05";
      const pack = (count: number) => ({ slug: HEALTH, ai: "Claude", text: "", count });
      const book = (...counts: number[]): Book => ({ week: "2027-01-03", questions: [], dose: { read: 12, answers: 11, lines: [], packs: counts.map(pack) } });
      const told = (week: string, text: string) => ({ ...results(SLUG), week_start: week, question: { ...results(SLUG).question, slug: HEALTH }, responses: results(SLUG).responses.slice(0, 1).map((r) => ({ ...r, response_text: text })) });

      test("이번 주 상자로 아직 남아 있으면 지난 주를 묻지 않는다", async () => {
        serve(gone);
        const now = book(30, 50);
        expect(await sizesOf(now, NOW)).toBe(now.dose);
        expect(asked).toEqual([]);
      });
      test("이번 주에 작은 상자만 나와 다 떨어졌으면, 남아 있을 상자가 나온 가장 가까운 주를 찾아 그 주를 적는다", async () => {
        serve((w) => (w === "2026-12-20" ? Response.json(told(w, "정관장 에브리타임 50포 세트가 무난해요.")) : w === "2026-12-27" ? Response.json(told(w, "정관장 에브리타임 30포가 무난해요.")) : gone()));
        const got = await sizesOf(book(30), NOW);
        expect(asked).toEqual(["2026-12-27", "2026-12-20"]);
        expect(sample(got, NOW)).toMatchObject({ pack: 50, boxes: 3, day: "chuseok" });
        expect(sizeLine(got)).toMatch(/^30포 상자는 Claude, 50포 상자는 12월 20일 주의 \S+ 답에 나온 크기입니다\.$/);
      });
      test("지난 주를 못 받으면 이번 주 것만으로 보여 준다", async () => {
        serve(() => Response.json({ code: "RATE_LIMITED" }, { status: 429 }));
        const now = book(30);
        expect(await sizesOf(now, NOW)).toBe(now.dose);
        expect(asked).toHaveLength(1);
      });
    });
  });
});

describe("식구끼리 겹치는 선물", () => {
  test.each([["정관장", "홍삼정"], ["홍삼", "정관장 에브리타임"], ["천지양 홍삼스틱", "정관장"], ["꽃", "꽃"]])("%s와 %s는 겹친다", (a, b) => expect([clashing(a, b), clashing(b, a)]).toEqual([true, true]));
  test.each([["정관장", "홍삼정과"], ["홍삼", "인삼주"], ["정관장", "풀리오"]])("%s와 %s는 겹치지 않는다", (a, b) => expect([clashing(a, b), clashing(b, a)]).toEqual([false, false]));
  test("이름이 달라도 홍삼끼리면 찜하기 전에 알리고, 누가 먼저인지 안다", () => {
    const plan: Plan = { ...newPlan("엄마"), claims: [{ id: "a", who: "첫째", gift: "정관장", at: 1 }, { id: "b", who: "둘째", gift: "홍삼정", at: 2 }] };
    expect(blockOf(plan, "홍삼 세트")).toMatchObject({ why: "taken", by: { who: "첫째" } });
    expect(takenBy(plan, plan.claims[1]!)?.who).toBe("첫째");
  });
});
