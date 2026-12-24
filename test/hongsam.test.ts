// 엄마의 홍삼 달력: 하루 한 포씩 세는 셈, 주소에 담는 것, 답에서 며칠 치인지 찾는 규칙, 달력을 걸지 않는 주
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import { YearRoom } from "@/components/YearRoom";
import { outIcs } from "@/lib/calendar";
import { addDays } from "@/lib/dates";
import { doseOf, dosesOf, isPack, packLine, packOf, packsSaid, readDose, type Dose, type DoseKind } from "@/lib/dose";
import { birthCode, birthOf, boxesLine, buyPath, calendarPath, codeOf, giftLine, giftsOf, isRed, lastTime, leftLine, leftOf, leftSay, momOnYear, monthsOf, ORDER, packChoices, redOf, setupOf, soonerLine, START, usualLine, whoLine, yearLine, yearNote, yearOf, type Given, type Setup } from "@/lib/hongsam";
import { newPlan } from "@/lib/plan";
import { HEALTH, PARENTS } from "@/lib/questions";
import { aiLabel, toBook, type RawResults } from "@/lib/shape";
import { savedBirth, savedLeft, savedYear, saveLeft, savePlan, saveYear } from "@/lib/store";
import { bulk, WEEK } from "./fixture.mjs";

const { shown } = vi.hoisted(() => ({ shown: { book: null as unknown, weeks: [] as unknown[] } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/lib/genrank", () => ({ giftBook: async () => shown.book, weeksOf: async () => shown.weeks ?? [] }));
afterEach(() => vi.unstubAllGlobals());

const NOW = "2026-12-23";
const of = (over: Partial<Setup> = {}, now = NOW) => yearOf({ ...START, ...over }, now)!;
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ");
/** 첫 추천이 정관장인 주의 답. 이름만 바꾼 시험용 응답이다 */
const redWeek = (add = "", name = "정관장"): RawResults[] => {
  const { results } = JSON.parse(JSON.stringify(bulk()).replaceAll("홍삼나라", name)) as { results: RawResults[] };
  if (add) results[0]!.responses[0]!.response_text += `\n${add}`;
  return results;
};
/** AI 두 곳이 그렇게 답한 질문 하나 */
const asked = (slug: string, ...texts: string[]): RawResults => ({
  question: { slug, text: "" },
  week_start: WEEK,
  models: [{ model_id: "anthropic/x", name: "x", weight: 2 }, { model_id: "openai/x", name: "x", weight: 1 }],
  responses: texts.map((response_text, i) => ({ model_id: ["anthropic/x", "openai/x"][i]!, status: "ok" as const, response_text, entities: [], citations: [] })),
});
const [THIRTY, FIFTY] = ["정관장 홍삼정 에브리타임 밸런스 30포가 대표 예시로 소개됐습니다.", "스틱형 홍삼이라 챙겨 먹기 편하고, 공식 제품 페이지 기준 50포 22만 3천 원입니다."];

describe("하루 한 포씩 센다", () => {
  const given = (date: string, boxes: number, over: Partial<Given> = {}): Given => ({ day: "seol", date, boxes, pack: 30, eaters: 1, ...over });

  test("설(2월 7일)에 세 상자면 마지막 포가 5월 7일이고, 다 떨어진 날이 바로 어버이날이다", () => {
    expect(leftOf(given("2027-02-07", 3), "2027-02-07")).toEqual({ all: 90, left: 90, last: "2027-05-07", out: "2027-05-08" });
    expect(leftOf(given("2027-02-07", 3), "2027-05-07").left).toBe(1);
    expect(leftOf(given("2027-02-07", 3), "2027-05-08").left).toBe(0);
  });
  test("올 추석(9월 25일)에 세 상자였다면 마지막 포가 12월 23일, 떨어지는 날이 12월 24일이다", () => {
    expect(leftOf(given("2026-09-25", 3), NOW)).toEqual({ all: 90, left: 1, last: "2026-12-23", out: "2026-12-24" });
  });
  test("두 분이 드시면 반만에 떨어진다", () => {
    expect(leftOf(given("2027-02-07", 3, { eaters: 2 }), "2027-02-08")).toEqual({ all: 90, left: 88, last: "2027-03-23", out: "2027-03-24" });
  });
  test("오늘 들고 온 세 상자는 90포이고 3월 22일까지다", () => {
    expect(boxesLine(3, NOW, 30)).toBe("30포짜리 세 상자면 90포. 하루 한 포씩 3월 22일까지 드십니다.");
  });
});

describe("다음에 드리는 날부터 1년", () => {
  test("셋이 네 번 30포 한 상자씩이면 360포이고, 1년에 360일을 드신다", () => {
    const y = of();
    expect(y).toMatchObject({ start: "2027-02-07", end: "2028-02-06", pouches: 360, on: 360, off: 5, over: 0, times: 4, rest: { from: "2028-02-02", to: "2028-02-06" } });
    expect(yearLine(y)).toBe("1년에 360일. 홍삼 없는 날은 5일");
    expect(momOnYear(y).says).toBe("닷새만 없네");
  });
  test("첫 화면의 말은 언제 셋이 무엇을 사면 며칠 치인지 조건까지 적는다", () => {
    expect(usualLine(30).replaceAll("\u00a0", " ")).toBe("남매 셋이 명절과 생신, 어버이날마다 한 상자씩이면 1년에 360일 치입니다.");
    expect(usualLine(50)).toContain("600일\u00a0치");
  });
  test("다음 설이 1년이 차기 전에 오면, 몇 년의 설인지와 그때도 드리면 빈 날이 채워진다고 알린다", () => {
    expect(of().sooner).toEqual({ day: "seol", date: "2028-01-27" });
    expect(soonerLine(of())).toBe("2028년 설은 1월 27일이라 1년이 차기 전에 옵니다. 그때도 한 상자씩이면 5일도 채워집니다.");
    expect(soonerLine(of({ days: ["parents"] }))).toBeNull();
  });
  test("생신이 양력과 음력 어느 날이든, 셋이 30포 한 상자씩이면 317일에서 360일이다", () => {
    const births = (["solar", "lunar"] as const).flatMap((kind) => Array.from({ length: 12 }, (_, m) => Array.from({ length: kind === "lunar" ? 30 : new Date(Date.UTC(2024, m + 1, 0)).getUTCDate() }, (_, d) => ({ kind, month: m + 1, day: d + 1 }))).flat());
    const on = births.map((birth) => of({ birth }).on);
    expect([births.length, Math.min(...on), Math.max(...on)]).toEqual([726, 317, 360]);
  }, 60_000);
  test("드시는 날과 없는 날을 더하면 1년이고, 드신 포와 넘어간 포를 더하면 드린 포다", () => {
    for (const kids of [2, 3, 4])
      for (const pack of [30, 50, 100])
        for (const eaters of [1, 2])
          for (const birth of [null, { kind: "solar", month: 10, day: 20 }, { kind: "lunar", month: 12, day: 30 }, { kind: "solar", month: 2, day: 29 }] as Setup["birth"][])
            for (const now of [NOW, "2027-02-07", "2027-09-16", "2028-02-29"]) {
              const y = yearOf({ kids, pack, eaters, birth, days: ORDER }, now)!;
              expect(y.on + y.off).toBe(y.cells.length);
              expect([365, 366]).toContain(y.cells.length);
              expect(y.on * eaters + y.over).toBe(y.pouches);
              expect(monthsOf(y).reduce((n, m) => n + m.on, 0)).toBe(y.on);
              expect(addDays(y.end, 1).slice(5)).toBe(y.start.slice(5) === "02-29" ? "03-01" : y.start.slice(5));
            }
  });
  test("앞 상자가 남아 있으면 이어서 드시고, 1년을 넘긴 포는 내년으로 넘어간다고 말한다", () => {
    const y = of({ birth: { kind: "solar", month: 10, day: 20 } });
    expect([y.on, y.off, y.over]).toEqual([325, 40, 35]);
    expect(yearLine(y)).toBe("1년에 325일. 홍삼 없는 날은 40일, 내년으로 넘어가는 포 35포");
    expect(yearLine(of({ pack: 100 }))).toBe("1년에 365일. 홍삼 없는 날이 하루도 없고, 내년으로 넘어가는 포 835포");
  });
  test("날을 끄거나 두 분이 드시면 줄고, 아무 날도 켜지 않으면 세지 않는다", () => {
    expect(yearLine(of({ days: ["seol", "parents", "chuseok"] }))).toBe("1년에 270일. 홍삼 없는 날은 95일");
    expect([of({ eaters: 2 }).on, of({ kids: 2 }).on]).toEqual([180, 240]);
    expect(yearOf({ ...START, days: [] }, NOW)).toBeNull();
  });
  test("달마다 1일의 요일과 드리는 날이 맞는다", () => {
    const [feb, , , may] = monthsOf(of());
    expect([feb!.label, feb!.first, feb!.on, feb!.gifts]).toEqual(["2월", 1, 22, ["seol"]]); // 2027년 2월 1일은 월요일, 7일부터 22일
    expect(may!.cells.filter((c) => c.gifts.length).map((c) => c.date)).toEqual(["2027-05-08"]);
  });
  test("같은 날 두 가지가 겹치면 상자도 두 배로 센다", () => {
    const y = of({ days: ["birth", "parents"], birth: { kind: "solar", month: 5, day: 8 } });
    expect([y.pouches, y.on, y.cells[0]!.gifts]).toEqual([180, 180, ["birth", "parents"]]);
  });
});

describe("한 사람만 사면", () => {
  const one = (over: Partial<Setup> = {}) => of({ one: true, ...over });
  test("남매가 몇이든 네 번에 120포이고, 1년에 120일을 드신다", () => {
    for (const kids of [2, 3, 4]) {
      expect(one({ kids })).toMatchObject({ pouches: 120, on: 120, off: 245, over: 0, times: 4 });
      expect(of({ kids }).pouches).toBe(kids * 120);
    }
    expect(yearLine(one())).toBe("1년에 120일. 홍삼 없는 날은 245일");
    expect(one({ pack: 50 }).pouches).toBe(200);
    expect(one({ eaters: 2 }).on).toBe(60);
  });
  test("남은 선물은 남매 수 × 날 수 − 날 수: 둘이면 넷, 셋이면 여덟, 넷이면 열둘이 다른 선물이 된다", () => {
    expect([2, 3, 4].map((kids) => giftsOf({ ...START, kids, one: true }, 4))).toEqual([{ all: 8, red: 4, other: 4 }, { all: 12, red: 4, other: 8 }, { all: 16, red: 4, other: 12 }]);
    expect(giftsOf(START, 4)).toEqual({ all: 12, red: 12, other: 0 });
    expect([giftLine(START, 4), giftLine({ ...START, one: true }, 4).replace("\u00a0", " ")]).toEqual(["선물 12개가 모두 홍삼", "홍삼은 4개, 나머지 8개는 다른 선물"]);
  });
  test("말과 엄마의 얼굴이 함께 바뀐다", () => {
    expect([whoLine(START, 4), whoLine({ ...START, one: true }, 4), whoLine({ ...START, one: true }, 1)]).toEqual(["셋이 네 번, 홍삼 한 상자씩이면", "때마다 한 사람만 사면", "한 사람만 사면"]);
    expect([momOnYear(of()).mood, momOnYear(one(), true)]).toEqual(["blank", { says: "이번엔 뭐가 올까?", mood: "smile" }]);
    // 한 사람만 사도 1년이 꽉 차는 큰 상자면 웃지 않는다
    expect(momOnYear(one({ pack: 100 }), true).mood).toBe("blank");
  });
  test("보내는 글은 저마다 샀을 때와 맞대고, 주소를 열면 한 사람만 산 달력이 그대로 열린다", () => {
    const s: Setup = { ...START, one: true };
    expect(yearNote(s, one(), of())).toBe("우리 셋이 네 번 다 홍삼을 사 가면 엄마는 1년에 360일 홍삼을 드신대요. 때마다 한 사람만 사면 120일이고, 나머지 8개는 다른 선물이 돼요.\n이번엔 누가 살까요?\n(한 상자 30포, 하루 한 포로 셈한 날수예요)");
    expect(calendarPath(s)).toBe("/calendar/3-sbpc-30-1-o");
    expect(setupOf("3-sbpc-30-1-o")).toEqual(s);
    // 앞 판에서 보낸 주소에는 -o가 없다
    expect(setupOf("3-sbpc-30-1")).toEqual(START);
  });
  test("먼저 누를 단추가 정관장이 적힌 찜 화면으로 가는 '이번엔 내가 살게요'로 바뀐다", () => {
    const show = (setup: Setup, alone = false) => renderToStaticMarkup(h(YearRoom, { setup, onChange: () => {}, now: NOW, red: redOf(toBook(WEEK, redWeek())), week: WEEK, alone }));
    const main = (html: string) => [...html.matchAll(/<(?:a|button)[^>]*class="main"[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(main(show(START))).toEqual(["이 달력, 단톡방에 보내기"]);
    expect(text(show(START))).toMatch(/1년에 360 ?일 홍삼 없는 날은 5일 한 사람만 사면\?/);
    const html = show({ ...START, one: true });
    expect(main(html)).toEqual(["이번엔 내가 살게요"]);
    expect(html).toContain(`href="/family#want=${encodeURIComponent("정관장")}"`);
    expect(text(html)).toMatch(/1년에 120 ?일 홍삼 없는 날은 245일 셋이 저마다 사면\?.*홍삼은 4개, 나머지 8개는 다른 선물/);
    // 받은 달력에서는 처음부터 이 단추가 먼저고 보내기는 테두리 단추다
    expect(main(show(START, true))).toEqual(["이번엔 내가 살게요"]);
    expect(show(START, true)).toMatch(/class="sub"[^>]*>이 달력, 단톡방에 보내기/);
    expect(buyPath(null)).toBe(`/family#want=${encodeURIComponent("정관장")}`);
  });
});

describe("지금 몇 포 남았는지 말한다", () => {
  const chuseok = (boxes: number): Given => ({ day: "chuseok", date: "2026-09-25", boxes, pack: 30, eaters: 1 });
  const seol = { name: "설", date: "2027-02-07" };
  test("내일 떨어질 때, 남았을 때, 이미 떨어졌을 때 다르게 말한다", () => {
    expect(leftSay(chuseok(3), NOW, seol)).toMatchObject({ left: 1, title: "추석에 세 상자였다면 내일 다 떨어집니다", other: false });
    expect(leftSay(chuseok(4), NOW, seol)).toMatchObject({ left: 31, title: "아직 31포 남았습니다", other: true });
    expect(leftSay(chuseok(1), NOW, seol)).toMatchObject({ left: 0, title: "추석에 한 상자였다면 10월 25일에 다 떨어졌습니다", other: false });
    expect(leftSay(chuseok(3), "2026-12-24", seol).title).toBe("추석에 세 상자였다면 어제가 마지막 포였습니다");
  });
  test("다음에 드리는 날에도 남아 있으면 그날 몇 포인지 적고 다른 것을 고르라고 한다", () => {
    expect(leftSay({ ...chuseok(3), pack: 50 }, NOW, seol).lead).toContain("설(2월 7일)에도 15포가 남아 있으니 이번에는 다른 것으로 고르세요");
    expect(leftSay(chuseok(4), NOW, seol).lead).toContain("설(2월 7일)에는 다 드신 뒤입니다");
  });
  test("다시 열면 첫 화면에 뜨는 한 줄", () => {
    expect(leftLine(chuseok(4), NOW)).toBe("엄마 홍삼, 오늘 31포 남았습니다");
    expect(leftLine(chuseok(3), NOW)).toBe("엄마 홍삼, 오늘 1포 남았습니다. 내일 떨어집니다");
    expect(leftLine(chuseok(3), "2027-01-02")).toBe("엄마 홍삼, 12월 24일에 떨어졌습니다");
  });
  test("마지막 그날은 오늘까지 친다. 생신을 적지 않았으면 고르게 하지 않는다", () => {
    expect([lastTime("chuseok", null, NOW), lastTime("seol", null, NOW), lastTime("parents", null, NOW), lastTime("birth", null, NOW)]).toEqual(["2026-09-25", "2026-02-17", "2026-05-08", null]);
    expect(lastTime("chuseok", null, "2026-09-25")).toBe("2026-09-25");
  });
  test("휴대폰 달력에는 떨어지는 날만 넣고 언제 몇 상자를 드렸는지는 넣지 않는다", () => {
    const ics = outIcs({ out: "2026-12-24", link: "https://example.com/", from: NOW, at: 1000 }).replace(/\r\n /g, "");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261224");
    expect(ics).toContain("SUMMARY:엄마 홍삼 떨어지는 날");
    expect(ics).toContain("TRIGGER:PT9H");
    expect(ics).not.toMatch(/추석|상자였/);
  });
});

describe("주소와 저장", () => {
  test("주소에는 남매 수, 켠 날, 포 수, 드시는 분만 있고 생신은 서버로 가지 않는 # 뒤에 있다", () => {
    const s: Setup = { kids: 4, days: ["seol", "birth", "chuseok"], pack: 50, eaters: 2, birth: { kind: "lunar", month: 3, day: 5 } };
    expect(calendarPath(s)).toBe("/calendar/4-sbc-50-2#b=l0305");
    expect(setupOf(codeOf(s))).toEqual({ ...s, birth: null });
    expect(birthOf(birthCode(s.birth!))).toEqual(s.birth);
    expect(calendarPath({ ...s, birth: null })).toBe("/calendar/4-sbc-50-2");
    expect(calendarPath({ ...s, days: ["seol"] })).toBe("/calendar/4-s-50-2");
  });
  test("고친 주소는 받지 않는다", () => {
    for (const bad of ["", "3", "9-sbpc-30-1", "3--30-1", "3-bs-30-1", "3-sbpc-31-1", "3-sbpc-030-1", "3-sbpc-5-1", "3-sbpc-995-1", "3-sbpc-30-3", "3-sbpc-30-1x", "3-sbpc-30-1-", "3-sbpc-30-1-x", "1-sbpc-30-1"]) expect(setupOf(bad)).toBeNull();
    for (const bad of [null, "l0230x", "s0230", "l0031", "l1331", "x0101"]) expect(birthOf(bad)).toBeNull();
  });
  test("단톡방 글에는 며칠인지와 셈한 날수라는 말이 있다", () => {
    expect(yearNote(START, of())).toBe("우리 셋이 네 번 다 홍삼을 사 가면 엄마는 1년에 360일 홍삼을 드신대요. 홍삼 없는 날은 5일이고요.\n이번엔 누가 살까요?\n(한 상자 30포, 하루 한 포로 셈한 날수예요)");
    expect(yearNote({ ...START, eaters: 2 }, of({ eaters: 2 }))).toContain("두 분은 1년에 180일");
  });

  describe("이 휴대폰에만", () => {
    beforeEach(() => {
      const kept = new Map<string, string>();
      vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    });
    test("고른 것과 남은 포를 적어 두었다가 그대로 읽고, 망가진 것은 버린다", () => {
      expect([savedYear(), savedLeft()]).toEqual([null, null]);
      const s: Setup = { ...START, kids: 2, birth: { kind: "solar", month: 5, day: 1 } };
      saveYear(s);
      expect(savedYear()).toEqual(s);
      // 한 사람만 사면 어떤지는 볼 때마다 눌러 보는 것이라 적어 두지 않는다
      saveYear({ ...s, one: true });
      expect(savedYear()).toEqual(s);
      const g: Given = { day: "chuseok", date: "2026-09-25", boxes: 3, pack: 30, eaters: 1 };
      saveLeft(g);
      expect(savedLeft()).toEqual(g);
      saveLeft({ ...g, date: "2026-99-99" });
      expect(savedLeft()).toBeNull();
      saveLeft(null);
      expect(savedLeft()).toBeNull();
    });
    test("찜 목록에 적어 둔 엄마 생신을 달력도 쓴다", () => {
      savePlan({ ...newPlan("아빠"), when: { kind: "lunar", month: 1, day: 2 }, whenAt: 1 });
      expect(savedBirth()).toBeNull();
      savePlan({ ...newPlan("엄마"), when: { kind: "lunar", month: 8, day: 20 }, whenAt: 1 });
      expect(savedBirth()).toEqual({ kind: "lunar", month: 8, day: 20 });
    });
  });
});

describe("답에서 며칠 치인지 찾는다", () => {
  const cases: Record<string, [DoseKind | null, string[]]> = {
    "며칠 치인지 적은 말": ["days", ["정관장 에브리타임은 30포, 한 달 치입니다.", "홍삼정 에브리타임 30일분이 무난해요.", "한 상자면 한 달 동안 드실 수 있어요.", "홍삼 스틱 100포는 석 달분이라 넉넉합니다."]],
    "하루에 드시는 양만 적은 말": ["daily", ["하루 한 포를 바로 마시는 제품이에요.", "홍삼정은 하루 한 번 한 숟가락씩 먹는 방식이에요.", "1일 1포 분말형 유산균이에요."]],
    "규칙이 가르지 못하는 말": ["unsure", ["석 달은 꾸준히 드셔야 해요.", "비타민은 두 달 치가 들어 있어요."]],
    "날수와 상관없는 말": [null, ["정관장 홍삼정 에브리타임 밸런스 30포가 대표 예시로 소개됐습니다.", "예산은 10만 원대로 잡으세요.", "홍삼은 부모님 선물로 무난해요.", "2025년 판매액 상위 품목은 비타민이었어요.", "포장은 3일 안에 옵니다."]],
  };
  for (const [what, [kind, list]] of Object.entries(cases)) test.each(list)(`${what}: %s`, (s) => expect(doseOf(s)).toBe(kind));

  test("정관장이나 홍삼이 나온 답만 읽고, 한 답에 두 번 나와도 한 편으로 센다", () => {
    const d = readDose(redWeek("정관장 30포는 한 달 치예요. 홍삼 한 상자면 한 달 동안 드셔요."), aiLabel);
    expect([d.answers, dosesOf(d, "days"), d.packs.map((p) => p.count)]).toEqual([6, 1, [30]]);
    expect(readDose(redWeek("", "꽃다발"), aiLabel)).toEqual({ read: 6, answers: 0, lines: [], packs: [] });
  });
  test("부모님 선물과 건강 선물을 물은 답만 센다. 홍삼이 든 화장품이나 술을 권한 답은 넣지 않는다", () => {
    const d = readDose([asked(PARENTS, "정관장이 무난해요.", "꽃이 무난해요."), asked(HEALTH, THIRTY!, FIFTY!), asked("beauty-best-general-4", "홍삼 원료를 넣은 화장품이에요. 홍삼 30포는 한 달 치예요.", "크림이 좋아요."), asked("food-makgeolli-best-general-4", "홍삼을 더한 술이에요.", "막걸리가 좋아요.")], aiLabel);
    expect([d.read, d.answers, d.lines.length]).toEqual([4, 3, 0]);
  });
  test("홍삼을 두고 한 문장만 근거로 둔다. 유산균이나 다른 환 이야기는 빼고, 이름을 다시 대지 않은 다음 문장은 둔다", () => {
    const d = readDose([asked(HEALTH, "홍삼정은 하루 한 번 한 숟가락씩 먹는 방식이에요. 1일 1포 분말형 유산균이에요. 하루 한 알을 씹어 먹는 제품이에요.", "정관장 에브리타임이 무난해요. 한 상자면 한 달 동안 드실 수 있어요. 일품기력보환은 하루 한 알을 씹어 먹어요.")], aiLabel);
    expect(d.lines.map((l) => [l.kind, l.text])).toEqual([["daily", "홍삼정은 하루 한 번 한 숟가락씩 먹는 방식이에요."], ["days", "한 상자면 한 달 동안 드실 수 있어요."]]);
  });
});

describe("한 상자의 크기는 이번 주 답에서 읽는다", () => {
  const of = (...texts: string[]) => readDose([asked(HEALTH, ...texts)], aiLabel);
  test("답에 나온 가장 작은 상자로 세고, 어느 AI가 몇 포를 말했는지 적는다", () => {
    const d = of(FIFTY!, THIRTY!);
    expect(packsSaid(d)).toEqual([{ count: 30, ais: ["ChatGPT"] }, { count: 50, ais: ["Claude"] }]);
    expect(packOf(d)).toBe(30);
    expect(packLine(d, 30)).toBe("이번 주 AI 답에 나온 상자는 30포(ChatGPT)와 50포(Claude)입니다. 적은 쪽으로, 하루 한 포씩 세었습니다.");
    expect(packLine(d, 50)).toContain("50포(Claude)입니다. 50포로, 하루 한 포씩 세었습니다.");
  });
  test("답이 바뀌면 처음 세는 상자와 결과도 바뀐다", () => {
    const d = of(FIFTY!, "꽃이 무난해요.");
    expect(packOf(d)).toBe(50);
    expect(packLine(d, 50)).toBe("이번 주 AI 답에 나온 상자는 50포(Claude)입니다. 하루 한 포씩 세었습니다.");
    expect(yearOf({ ...START, pack: packOf(d) }, NOW)).toMatchObject({ pouches: 600, on: 365, off: 0 });
    expect(packOf(of("홍삼 스틱 20포가 좋아요.", "꽃"))).toBe(20);
  });
  test("답에 크기가 없으면 제조사 상품에 적힌 30포로 세고 그렇게 적는다", () => {
    for (const d of [of("정관장이 무난해요.", "꽃"), null, undefined]) expect(packOf(d)).toBe(30);
    expect(packLine(of("정관장이 무난해요.", "꽃"), 30)).toBe("이번 주 AI 답에는 한 상자가 몇 포인지 나오지 않았습니다. 제조사 상품에 적힌 30포로, 하루 한 포씩 세었습니다.");
  });
  test("상자의 크기로 볼 수 없는 수는 읽지 않고, 고를 수 있는 크기는 넷까지다", () => {
    expect([10, 30, 100, 200, 5, 31, 365, NaN].map(isPack)).toEqual([true, true, true, true, false, false, false, false]);
    expect(of("홍삼 365포 기획전이에요.", "홍삼 포인트 30포인트를 드려요.").packs).toEqual([]);
    const said = (n: number): Dose => ({ read: 1, answers: 1, lines: [], packs: [{ count: n, slug: HEALTH, ai: "Claude", text: "" }] });
    expect([packChoices(undefined, 30), packChoices(said(20), 20), packChoices(said(60), 100)]).toEqual([[30, 50, 100], [20, 30, 50, 100], [30, 50, 60, 100]]);
  });
});

describe("달력을 거는 주와 걸지 않는 주", () => {
  const home = async (raws: RawResults[]) => {
    shown.book = toBook(WEEK, raws);
    const html = renderToStaticMarkup(await Home());
    return { html, got: text(html) };
  };
  test("정관장부터 권한 주: 한 문장 뒤에 바로 단추가 있고, 이야기 아래 첫 칸이 달력이다", async () => {
    const { got } = await home(redWeek());
    expect(got).toMatch(/찜하기 AI 여섯 곳이 모두 정관장부터 권합니다\. GenRank\.com 12월 20일 주 장롱 문 닫아 보기 남매 셋이 명절과 생신, 어버이날마다 한 상자씩이면 1년에 360일 치입니다\. 달력으로 보기 (정관장 ){6}문 좀 닫아 줄래\?/);
    expect(got).toMatch(/물은 답 6편이 모두 정관장이나 홍삼을 말했지만, 한 상자가 며칠 치인지 적은 답은 없었습니다.*GenRank\.com 12월 20일 주/);
    expect(got.indexOf("홍삼 한 상자씩이면")).toBeLessThan(got.indexOf("엄마 선물은 이렇게 겹칩니다"));
    expect(got).toContain("실제로 드신 날은 아닙니다");
    expect(got).toContain("드시는 약이 있으면 먼저 확인하세요");
  });
  test("처음 받는 화면에도 큰 숫자가 글자로 적혀 있다", async () => {
    const { html } = await home(redWeek());
    expect(html).toMatch(/1년에 <i[^>]*><span>\d+<\/span><\/i>일/);
  });
  test("상자의 크기가 바뀐 주에는 첫 화면의 말과 달력이 함께 바뀐다", async () => {
    const { html, got } = await home([...redWeek(), asked(HEALTH, FIFTY!)]);
    expect(got).toContain("1년에 600일 치입니다");
    expect(got.replaceAll("\u2060", "")).toContain("이번 주 AI 답에 나온 상자는 50포(Claude)입니다");
    expect(html).toMatch(/<i[^>]*><span>36[56]<\/span><\/i>일/);
  });
  test("생신은 달력에서만 적는다. 달력이 없는 주에는 아래 띠가 나온다", async () => {
    expect((await home(redWeek())).got).not.toContain("엄마 음력 생신 적어 두기");
    expect((await home(redWeek("", "꽃다발"))).got).toContain("엄마 음력 생신 적어 두기");
  });
  test("다른 이름이 첫 추천인 주에는 달력도 며칠이라는 말도 나오지 않는다", async () => {
    const { html, got } = await home(redWeek("", "꽃다발"));
    expect(html).not.toContain('id="year"');
    expect(got).not.toMatch(/1년에 \d+ ?일|몇 포 남았을까요|한 사람만 사면/);
    expect(got).toMatch(/꽃다발부터 권합니다.*문 닫아 보기/);
  });
  test("엄마 선물 답이 비면 걸지 않는다", async () => {
    const { html } = await home(redWeek().filter((r) => r.question.slug !== "products-best-general-2"));
    expect(html).not.toContain('id="year"');
  });
  test("며칠 치인지 적은 답이 생기면 없다고 하지 않고 그 수를 쓴다. 가르지 못한 말이 있어도 없다고 하지 않는다", async () => {
    expect((await home(redWeek("정관장 30포는 한 달 치예요."))).got).toContain("물은 답 6편 가운데 한 상자가 며칠 치인지 적은 답은 1편입니다");
    const { got } = await home(redWeek("홍삼은 석 달은 꾸준히 드셔야 해요."));
    expect(got).not.toContain("적은 답은 없었습니다");
    expect(got).toContain("규칙이 가르지 못한 답 1편");
  });
  test("정관장이 아닌 이름은 셈하지 않는다", () => {
    expect(["정관장", "정관장 홍삼정", "정관장 (한국인삼공사)"].map(isRed)).toEqual([true, true, true]);
    expect(["설화수", "천녹홍삼", "풀리오"].map(isRed)).toEqual([false, false, false]);
    expect(redOf(toBook(WEEK, redWeek()))).toMatchObject({ first: 6, asked: 6 });
  });
  test("AI 답을 받지 못해도 받은 달력은 열리고, 답을 읽었다는 말은 하지 않는다", () => {
    const got = text(renderToStaticMarkup(h(YearRoom, { setup: START, onChange: () => {}, now: NOW, red: null, alone: true })));
    expect(got).toContain("1년에 360일. 홍삼 없는 날은 5일");
    expect(got).toContain("2027년 5월 31일, 어버이날");
    expect(got).not.toMatch(/AI 답|GenRank/);
  });
});
