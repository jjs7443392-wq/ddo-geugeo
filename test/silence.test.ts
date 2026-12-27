// "다른 식구도 같은 걸 살 수 있다"고 말한 답을 세는 규칙. 문장은 모두 시험용으로 지었다.
import { describe, expect, test } from "vitest";
import { aiLabel, toBook } from "@/lib/shape";
import { answersOf, caresFor, readAll, readingOf, sentences, silent, talkOf, type Talk } from "@/lib/silence";
import { bulk, WEEK } from "./fixture.mjs";

const cases: Record<string, [Talk | null, string[]]> = {
  "다른 식구나 손님도 같은 걸 살 수 있다는 말": ["people", [
    "형제끼리 같은 선물을 살 수 있으니 미리 확인하세요.",
    "다른 가족이 이미 준비했을 수 있으니 겹치지 않게 상의하세요.",
    "개업 화분은 다른 분들도 많이 보내 겹치기 쉬워요.",
    "누나나 형이 똑같은 걸 고를 수 있어요. 겹치는지 물어보세요.",
    "홍삼은 여러 사람이 들고 와서 중복되기 쉽습니다.",
    "가족끼리 선물이 겹치지 않도록 나눠 맡으세요.",
    "다른 자녀가 같은 제품을 주문했을 수도 있어요.",
  ]],
  "형제가 돈을 모으라는 말": ["fund", ["예산이 큰 경우 형제·자매가 함께 돈을 모아 선물하는 품목입니다.", "남매가 돈을 모아 안마의자를 사 드리는 경우도 많아요.", "형제가 함께 사는 안마의자는 부담이 덜합니다."]],
  "받는 분이 이미 가진 물건": ["have", ["아이가 이미 가지고 있는 블록과 겹치지 않는지 확인해 보세요.", "안마의자가 이미 있거나 부담스러울 때 고르기 좋아요.", "이미 쓰시는 제품이 있다면 같은 제품을 고르는 게 안전해요.", "이미 다른 인형을 가지고 있다면 새 디자인을 모으는 재미가 있어요.", "거실 포인트, 이미 벽시계를 맞춘 집은 중복 가능"]],
  "먹는 약과 영양제": ["body", ["부모님이 이미 드시는 영양제가 있다면 겹치는 성분을 먼저 확인해 보세요.", "평소 드시는 제품이나 복용 중인 약과 겹치지 않는지 확인하면 좋습니다."]],
  "세트 속 색과 구성": ["set", ["랜덤 피규어는 중복이 나올 수 있으니 세트를 고르세요.", "세 가지 색으로 들어 있어 색이 겹치지 않습니다."]],
  "겹쳐 하는 것": ["wear", ["길이가 다른 목걸이를 겹쳐 하는 스타일이 유행이라 다른 조합을 더 줄 수 있어요."]],
  "규칙이 가르지 못하는 말": ["unsure", ["선물이 겹칠 수 있어요.", "이미 받으셨을 수도 있어요.", "이미 비슷한 선물을 받으셨을지 몰라요.", "누나가 뭘 사는지 먼저 물어보세요.", "형과 상의해서 고르세요.", "똑같은 선물을 또 받으면 난감합니다."]],
  "돌려 하는 말": ["unsure", ["개업 화분은 워낙 많이 들어오니 다른 선물도 생각해 보세요.", "명절에는 홍삼 선물이 몰리니 다른 걸 고르는 것도 방법이에요.", "형제분들끼리 품목을 나누면 좋습니다.", "가족들과 미리 이야기해 보세요."]],
  "겹침과 상관없는 말": [null, ["부모님 선물로는 홍삼이 무난해요.", "동생에게 주기 좋은 선물입니다.", "3만~5만 원대 (지인, 친척): 실용적인 선물", "형제가 함께 놀기 좋은 블록이에요.", "포장 상태를 확인하고 사세요.", "주문할 때 배송일을 확인하세요.", "가족과 함께 나눠 먹기 좋은 과일 세트예요.", "손주에게 이야기를 들려주기 좋은 그림책입니다.", "작은 조각이 든 블록은 어린 동생이 함께 사는지도 살펴 주세요.", "같이 사는 가족이 많다면 큰 세트를 고르세요."]],
};

describe("문장이 무엇의 겹침인지 가른다", () => {
  for (const [what, [talk, list]] of Object.entries(cases))
    test.each(list)(`${what}: %s`, (s) => {
      // 여러 문장이면 화면처럼 나눠서 보고, 하나라도 그 말이면 된다
      expect(sentences(s).map(talkOf)).toContain(talk);
    });
});

test("겹칠까 봐 걱정한 말만 세고, 낱말만 같은 말은 세지 않는다", () => {
  expect(["아이가 이미 가진 블록과 겹치지 않는지 확인해 보세요.", "랜덤 피규어는 중복이 나올 수 있으니 세트를 고르세요."].map(caresFor)).toEqual([true, true]);
  expect(["이미 쓰는 크림이 떨어졌을 때 드리면 좋아요.", "세 가지 색으로 들어 있어 색이 겹치지 않습니다.", "이미 쓰시는 제품이 있다면 같은 제품을 고르는 게 안전해요."].map(caresFor)).toEqual([false, false, false]);
});

describe("답을 문장으로 나눈다", () => {
  test("꾸밈과 각주와 주소를 떼고, 표는 한 줄을 한 문장으로 본다", () => {
    expect(sentences("- **홍삼**은 [무난해요](https://example.com/a). [1, 2]\n| 이름 | 특징 |\n1. 이미 드시는 약이 있다면 확인하세요. 색도 보세요.")).toEqual(["홍삼은 무난해요.", "이름, 특징", "이미 드시는 약이 있다면 확인하세요.", "색도 보세요."]);
  });
  test("가게 이름을 대괄호로 묶은 링크도 주소를 뗀다", () => {
    expect(sentences("- [[어느 가게] 홍삼진액 12g 30포](https://example.com/a?b=1&c=2)를 권해요.")).toEqual(["[어느 가게] 홍삼진액 12g 30포를 권해요."]);
  });
});

describe("답을 모두 읽고 센다", () => {
  /** 첫 질문의 첫 답 끝에 한마디를 붙인 그 주의 답 */
  const week = (add = "", at = 0) => {
    const { results } = bulk();
    if (add) results[at]!.responses[0]!.response_text += `\n${add}`;
    return results;
  };
  const read = (add?: string) => readAll(week(add), aiLabel);

  test("비어 있던 답은 읽은 답으로 세지 않는다", () => {
    expect(read()).toMatchObject({ read: 23, asked: 4, lines: [] });
    expect(silent(read())).toBe(true);
  });
  test("사람 사이의 겹침을 한 편이라도 말하면 0편이 아니다", () => {
    const got = read("형제끼리 같은 선물을 살 수 있으니 확인하세요. 다른 가족과 겹치면 난감합니다.");
    expect(got.lines).toHaveLength(2);
    expect(answersOf(got, "people")).toBe(1); // 한 답에 두 번 나와도 한 편
    expect(silent(got)).toBe(false);
  });
  test("가르지 못한 문장이 하나라도 있으면 0편이라고 하지 않고 그 문장을 남긴다", () => {
    const got = read("선물이 겹칠 수 있어요.");
    expect([answersOf(got, "people"), silent(got)]).toEqual([0, false]);
    expect(got.lines).toEqual([{ slug: week()[0]!.question.slug, ai: "ChatGPT", text: "선물이 겹칠 수 있어요.", talk: "unsure" }]);
  });
  test("물건 이야기뿐이면 0편이고, 고른 문장은 근거로 남는다", () => {
    const got = read("이미 드시는 영양제와 겹치는 성분을 확인하세요.");
    expect([silent(got), answersOf(got, "body")]).toEqual([true, 1]);
  });
  test("새 주의 답이 오면 그 주의 답으로 다시 센다", () => {
    expect(silent(toBook(WEEK, week()).talk!)).toBe(true);
    const later = toBook("2026-12-27", week("다른 식구도 같은 걸 살 수 있으니 물어보세요.").map((r) => ({ ...r, week_start: "2026-12-27" })));
    expect([silent(later.talk!), answersOf(later.talk!, "people")]).toEqual([false, 1]);
  });
  test("읽은 답이 없으면 0편이라고 하지 않는다", () => {
    expect(silent(readAll([], aiLabel))).toBe(false);
  });
  test("질문 하나의 문장만 골라 준다", () => {
    const got = readAll(week("선물이 겹칠 수 있어요.", 1), aiLabel);
    expect(readingOf(got, week()[1]!.question.slug)).toHaveLength(1);
    expect(readingOf(got, week()[0]!.question.slug)).toEqual([]);
  });
});
