import { describe, expect, test } from "vitest";
import { toIndex } from "@/lib/find";
import { after, cases, caseList, nearBrands, nextClash, shared, toTopics, unsure } from "@/lib/odds";
import { firstBy, head, toBook } from "@/lib/shape";
import type { Question } from "@/lib/types";
import { afterVerdict, giftVerdict, questionVerdict } from "@/lib/verdict";

/** 답 하나를 글자로 적는다: "가나다" 는 가, 나, 다 순서로 말했다는 뜻 */
function ask(...answers: string[]): Question {
  const names = [...new Set(answers.join(""))];
  return {
    slug: "q",
    text: "부모님 선물 추천해 줘",
    occasion: "부모님",
    ais: answers.map((_, i) => ({ id: `ai${i}`, label: `AI${i}`, sources: [] })),
    silent: [],
    gifts: names
      .map((n) => ({ id: n, slug: n, name: n, said: answers.flatMap((a, i) => (a.includes(n) ? [{ ai: `ai${i}`, rank: a.indexOf(n) + 1, why: null }] : [])) }))
      .sort((a, b) => b.said.length - a.said.length),
  };
}

describe("몇이서 묻느냐에 따라 겹치는 경우", () => {
  test("모두 같은 이름부터 말하면 어떻게 골라도 겹친다", () => {
    expect(cases(ask("가나", "가다", "가라", "가마", "가바", "가사"), 3)).toMatchObject({ n: 3, all: 20, hit: 20 });
  });
  test("두 이름이 셋씩 갈리면 둘일 때 15가지 가운데 6가지, 셋이면 다 겹친다", () => {
    const q = ask("가", "가", "가", "나", "나", "나");
    expect(cases(q, 2)).toMatchObject({ n: 2, all: 15, hit: 6 });
    expect(cases(q, 3)).toMatchObject({ n: 3, all: 20, hit: 20 });
  });
  test("맨 먼저 말한 이름이 다 다르면, 뒤에 같은 이름이 있어도 겹친 것으로 세지 않는다", () => {
    const q = ask("가하", "나하", "다하", "라하");
    expect(cases(q, 2).hit).toBe(0);
    expect(questionVerdict(q).title).toBe("맨 먼저 듣는 이름은 저마다 다릅니다");
    expect(giftVerdict(q.gifts.find((g) => g.name === "하")!, q).lead).toContain("맨 먼저 말한 곳은 없습니다");
  });
  test("이름은 달라도 같은 브랜드면 따로 센다", () => {
    const q = ask("가", "나", "다", "라");
    q.gifts.forEach((g, i) => (g.name = ["탬버린즈", "탬버린즈 핸드크림 000", "이솝", "논픽션"][i]!));
    expect(cases(q, 3)).toEqual({ n: 3, all: 4, hit: 0, near: 2 });
    expect(nearBrands(q)).toEqual(["탬버린즈"]);
  });
  test("브랜드 이름 없이 물건 이름끼리만 만나도 같은 브랜드로 센다", () => {
    const q = ask("가", "나", "다", "라", "마", "바");
    q.gifts.forEach((g, i) => (g.name = ["탬버린즈 핸드크림 000", "탬버린즈", "탬버린즈 쉘 퍼퓸 핸드 카모", "이솝", "논픽션", "록시땅"][i]!));
    expect(cases(q, 3)).toEqual({ n: 3, all: 20, hit: 0, near: 10 });
  });
  test("이름이 똑같은 겹침과 브랜드만 같은 겹침을 나눠 센다", () => {
    const q = ask("가", "가", "나", "다", "라", "마");
    const names: Record<string, string> = { 가: "TWG 티 컬렉션", 나: "Osulloc", 다: "오설록 티 에디션", 라: "루피시아", 마: "쌍계" };
    for (const g of q.gifts) g.name = names[g.id]!;
    expect(cases(q, 3)).toEqual({ n: 3, all: 20, hit: 4, near: 8 });
    expect(nearBrands(q)).toEqual(["Osulloc"]);
  });
  test("맨 먼저 말한 이름이 두 곳에만 기록됐으면 겹친다고도 다르다고도 하지 않는다", () => {
    const q = ask("가", "나", "다", "다");
    for (const g of q.gifts) g.said = g.said.map((s) => (["ai2", "ai3"].includes(s.ai) ? { ...s, rank: 2 } : s));
    expect(questionVerdict(q).title).toBe("첫 추천이 겹치는지는 셀 수 없습니다");
    expect(questionVerdict(q).lead).toContain("2곳뿐입니다");
  });
  test("셀 경우가 하나뿐인 인원은 보여 주지 않는다", () => {
    expect(caseList(ask("가", "나", "다", "라")).map((c) => c.n)).toEqual([2, 3]);
  });
});

describe("한 사람이 맡고 난 다음", () => {
  const q = ask("가나다", "가라바", "가라사", "가아자");
  test("남은 답의 맨 위에서 다시 겹치는 이름을 찾는다", () => {
    expect(after(q, head(q))).toMatchObject({ count: 2, items: [{ name: "라" }] });
    expect(afterVerdict(head(q), q).next.map((g) => g.name)).toEqual(["라"]);
  });
  test("다시 겹치는 이름이 없으면 한 사람만 맡으면 된다고 말한다", () => {
    const calm = ask("가나", "가다", "가라");
    expect(afterVerdict(head(calm), calm)).toMatchObject({ next: [] });
  });
  test("비기면 둘 다 알린다", () => {
    const tie = ask("가나", "가나", "가다", "가다", "가라");
    expect(afterVerdict(head(tie), tie).title).toBe("가를 빼면 AI 두 곳씩 나, 다를 맨 앞에 둡니다");
  });
  test("맨 먼저 말한 AI가 둘 이상인 이름을 앞에 세운다", () => {
    const mixed = ask("가하", "가", "나하", "다하", "라하");
    expect(head(mixed).name).toBe("가");
    expect(shared(mixed).map((g) => [g.name, firstBy(g)])).toEqual([["가", 2], ["하", 0]]);
  });
});

describe("찜 목록에서 다음에 겹칠 이름", () => {
  const q = ask("가나", "가라바", "가라사", "가아");
  const book = { week: "2026-12-20", questions: [q] };
  const names = toIndex(book);
  const orders = toTopics(book, names);
  test("찜한 것을 빼고 다시 센다", () => {
    expect(nextClash(names, orders, ["가"])).toMatchObject({ entries: [{ name: "라" }], count: 2, asked: 4, topic: { slug: "q" } });
  });
  test("찜한 것이 나온 다른 질문에서 더 많이 겹치면 그 이름을 알린다", () => {
    const other = { ...ask("마가", "마나", "마다"), slug: "q2" };
    const both = { week: "2026-12-20", questions: [q, other] };
    const list = toIndex(both);
    expect(nextClash(list, toTopics(both, list), ["가"])).toMatchObject({ entries: [{ name: "마" }], count: 3, topic: { slug: "q2" } });
  });
  test("열 번째 뒤에 나온 이름을 찜해도 그 질문을 찾는다", () => {
    const long = ask("가나다라마바사아자차카", "가하");
    const one = { week: "2026-12-20", questions: [long] };
    const list = toIndex(one);
    expect(nextClash(list, toTopics(one, list), ["카"])).toMatchObject({ entries: [{ name: "가" }], count: 2 });
  });
  test("앞 순위가 빠진 답은 맨 먼저 말한 이름을 모르는 것으로 둔다", () => {
    const gap = ask("가나", "가다", "가라", "가마");
    for (const g of gap.gifts) g.said = g.said.map((s) => (s.ai === "ai3" ? { ...s, rank: s.rank + 4 } : s));
    expect(cases(gap, 3)).toMatchObject({ n: 3, all: 1, hit: 1 });
    expect(unsure(gap)).toEqual(["AI3"]);
    expect(firstBy(head(gap))).toBe(3);
  });
  test("그것까지 찜하면 더 알릴 것이 없다", () => {
    expect(nextClash(names, orders, ["가", "라"])).toBeNull();
  });
  test("AI 답에 없는 선물만 찜했으면 말하지 않는다", () => {
    expect(nextClash(names, orders, ["없는것"])).toBeNull();
  });
});
