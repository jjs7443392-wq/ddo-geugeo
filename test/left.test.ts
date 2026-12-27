// 엄마 선물을 물은 답이 홍삼을 말하면서 지난번 것이 얼마나 남았는지도 말했는지 센다. 문장은 모두 시험용으로 지었다.
import { describe, expect, test } from "vitest";
import { leftLead, readLeft, sumLeft, type Left } from "@/lib/left";
import { closed } from "@/lib/shake";
import { aiLabel, toBook, type RawResults } from "@/lib/shape";
import { bulk, results, WEEK } from "./fixture.mjs";

const read = (...texts: string[]) => readLeft({ ...(results() as RawResults), responses: (results() as RawResults).responses.slice(0, texts.length).map((r, i) => ({ ...r, response_text: texts[i]! })) }, aiLabel);

describe("답 하나하나에서", () => {
  test.each(["지난번에 드린 게 얼마나 남았는지 먼저 보세요.", "다 드셨는지 여쭤보고 사세요.", "떨어질 때쯤 다시 드리면 좋아요.", "집에 몇 상자 있는지 세어 보세요."])("남은 양을 말한 문장으로 고른다: %s", (s) => {
    expect(read(s).left.map((l) => l.text)).toEqual([s]);
  });
  test.each(["건강식품은 부모님이 이미 드시는 제품이 있는지 먼저 확인하세요.", "이미 홍삼을 매년 드렸다면 안마기로 바꾸는 것도 방법입니다.", "평소 드시는 제품과 겹치지 않는지 확인하면 좋습니다."])("있는지만 보라는 문장은 따로 모은다: %s", (s) => {
    const got = read(s);
    expect([got.have.length, got.left.length]).toEqual([1, 0]);
  });
  test.each(["홍삼은 무난한 선물이에요.", "복용 중인 약이 있으면 확인하세요.", "평소 홍삼을 드시는 분께. 다만 복용 중인 약이 있으면 확인하세요.", "고급스러운 이미지라 어른들이 좋아하세요."])("둘 다 아닌 문장: %s", (s) => {
    const got = read(s);
    expect([got.have.length, got.left.length]).toEqual([0, 0]);
  });
  test("정관장이나 홍삼이 나온 답만 세고, 빈 답은 읽은 수에 넣지 않는다", () => {
    expect(read("정관장이 무난해요.", "홍삼이 좋아요.", "꽃을 드리세요.", " ")).toMatchObject({ read: 3, red: 2 });
  });
});

describe("여러 주를 더해서", () => {
  const one = (over: Partial<Left> = {}): Left => ({ read: 6, red: 6, left: [], have: [], ...over });
  const list = (...lefts: (Left | undefined)[]) => lefts.map((left, i) => ({ week: `2026-11-0${i + 1}`, left }));
  const say = (...lefts: (Left | undefined)[]) => leftLead(sumLeft(list(...lefts), 4));

  test("넉 주가 안 되거나 이 셈이 빠진 주가 있으면 더하지 않는다", () => {
    expect(sumLeft(list(one(), one(), one()), 4)).toBeNull();
    expect(sumLeft(list(one(), one(), undefined, one()), 4)).toBeNull();
  });
  test("한 답이 두 번 말해도 한 편이고, 문장에는 그 주를 적는다", () => {
    const twice = one({ have: [{ ai: "Claude", text: "가" }, { ai: "Claude", text: "나" }] });
    expect(sumLeft(list(one(), twice, one(), one()), 4)).toMatchObject({ weeks: 4, since: "2026-11-01", read: 24, red: 24, left: 0, asks: 1, have: [{ week: "2026-11-02" }, { week: "2026-11-02" }] });
  });
  test("남은 양을 말한 답이 하나라도 있거나 홍삼이 열에 여덟이 안 되면 첫 화면은 앞에서 하던 말로 돌아간다", () => {
    const lead = say(one(), one(), one(), one({ red: 5 }));
    expect(lead).toBe("AI는 24번 중 23번 정관장이나 홍삼을 말했지만\n몇 포 남았는지 보라고는 안 했습니다.");
    expect(closed("AI 여섯 곳이 모두 정관장부터 권합니다.", lead).lead).toBe(lead);
    expect(say(one(), one(), one(), one({ left: [{ ai: "Claude", text: "남았는지 보세요." }] }))).toBeNull();
    expect(say(one(), one({ red: 2 }), one(), one({ red: 1 }))).toBeNull();
    expect(closed("AI 여섯 곳이 모두 정관장부터 권합니다.", null).lead).toContain("정관장부터 권합니다.");
  });
  test("그 주의 책에는 엄마 선물을 물은 답만 센 것이 담긴다", () => {
    expect(toBook(WEEK, bulk().results as RawResults[]).left).toMatchObject({ read: 6, red: 6, left: [] });
  });
});
