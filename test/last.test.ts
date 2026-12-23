// 드린 선물과 새로 잰 답 맞대기. 화면에 쓰는 수는 모두 여기서 나온다
import { describe, expect, test } from "vitest";
import type { Entry, Topic } from "@/lib/find";
import { freshFirst, lastGift, yearWord } from "@/lib/last";
import { spanOf } from "@/lib/shape";

const PARENTS = "products-best-general-2";
const PHONE = "electronics-phones-best-general-4";
const WINE = "food-wine-best-wine-gift";
const e = (name: string, q: string, said: number, first: number, more: Partial<Entry> = {}): Entry => ({ name, slug: name, q, said, asked: 4, first, ...more });
const names: Entry[] = [
  e("정관장(KGC인삼공사 브랜드)", PARENTS, 4, 4, { kinds: ["홍삼"], weeks: [8, 8] }),
  e("풀리오", PARENTS, 2, 0, { kinds: ["안마기"], weeks: [6, 8] }),
  e("세라젬", PARENTS, 2, 0, { kinds: ["안마기"] }),
  e("삼성 갤럭시 A37", PHONE, 1, 1),
  e("갤럭시 A18 LTE", PHONE, 2, 1),
  e("LG 폴더 2", PHONE, 2, 1),
  e("몬테스 알파", WINE, 1, 0),
];
const t = (slug: string, first: number, order: number[][]): Topic => ({ slug, text: "", words: slug === WINE ? "와인" : "", said: 0, asked: 4, first, order });
const topics = [t(PARENTS, 4, [[0, 1], [0, 2], [0, 1], [0]]), t(PHONE, 1, [[3], [4, 5], [5, 4], []]), t(WINE, 0, [[6], [], [], []])];
const last = (gift: string, to?: string) => lastGift(gift, "작년", names, topics, to);

describe("작년에 드린 선물과 맞대기", () => {
  test("여러 곳이 또 맨 먼저 권하면 그 수와 몇 주나 나왔는지 말한다", () => {
    expect(last("정관장")).toEqual({ title: "작년에도 정관장, 이번에도 또\u00a0그거입니다", lead: "새로 잰 답도 엄마 선물을 물으면 AI 네 곳이 모두 정관장부터 권합니다. 지난 8주 내내 나온 이름입니다. 올해는 다른 걸로 찜해 두세요.", again: true, q: PARENTS });
  });
  test("드린 이름이 더 길어도 AI가 말한 이름으로 말한다", () => {
    expect(last("정관장 홍삼정 에브리타임").title).toBe("작년에도 정관장, 이번에도 또\u00a0그거입니다");
  });
  test("맨 먼저가 아니면 몇 편에 나왔는지, 빠진 주가 있으면 그대로 말한다", () => {
    expect(last("풀리오")).toMatchObject({ title: "작년에 드린 풀리오, 이번에도 또\u00a0나옵니다", again: true });
    expect(last("풀리오").lead).toContain("답 네 편 가운데 두 편에 나옵니다. 지난 8주 가운데 6주에 나온 이름입니다");
  });
  test("갈래를 적으면 그 갈래의 이름을 모두 세고, 한 이름의 주 수를 갈래의 것처럼 쓰지 않는다", () => {
    expect(last("안마기").lead).toBe("새로 잰 답도 엄마 선물을 물은 답 네 편 가운데 세 편에 안마기가 나옵니다(풀리오, 세라젬 같은 이름). 올해는 다른 걸로 찜해 두세요.");
  });
  test("브랜드만 적어도 그 브랜드의 다른 이름까지 센다", () => {
    expect(last("갤럭시").title).toBe("작년에도 갤럭시, 이번에도 효도폰은 또\u00a0그거입니다");
    expect(last("몬테스 알파").title).toBe("작년에는 몬테스 알파를 드렸습니다");
    expect(last("갤럭시").lead).toContain("AI 네 곳 가운데 두 곳이 갤럭시부터 권합니다");
  });
  test("없는 이름이면 없다고, 갈래만 적었으면 이름을 적어 달라고 한다", () => {
    expect(last("용돈")).toMatchObject({ again: false, q: null });
    expect(last("용돈").lead).toContain("찾지 못했습니다");
    expect(last("와인").lead).toContain("어떤 이름이었는지까지 적으면");
  });
  test("아빠 목록에서는 엄마 선물이라고 하지 않는다", () => {
    expect(last("정관장", "아빠").lead).toContain("부모님 선물을 물으면");
    expect(freshFirst(names, topics)!.lead).toBe("새로 잰 답도 엄마 선물을 물으면 AI 네 곳이 모두 정관장부터 권합니다.");
    expect(freshFirst([], [])).toBeNull();
  });
  test("해를 부르는 말", () => {
    expect([yearWord(2025, 2026), yearWord(2026, 2026), yearWord(2023, 2026)]).toEqual(["작년", "올해", "2023년"]);
  });
  test("기록에 빠진 주가 있으면 몇 주라고 말하지 않는다", () => {
    const week = (w: string, said: number) => ({ week: w, said, asked: 4 });
    expect(spanOf([week("2026-12-06", 1), week("2026-12-13", 0), week("2026-12-20", 3)])).toEqual([2, 3]);
    expect(spanOf([week("2026-12-06", 1), week("2026-12-20", 3)])).toBeNull();
    expect(spanOf([week("2026-12-20", 3)])).toBeNull();
    expect(spanOf(undefined)).toBeNull();
  });
});
