// 흔들어 보는 상자: 셈과 문장, 상자 안의 막대, 첫 화면에 처음부터 적혀 있는 글
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import Home from "@/app/page";
import type { Dose } from "@/lib/dose";
import type { Given } from "@/lib/hongsam";
import { HEALTH } from "@/lib/questions";
import { after, arrived, boxFrom, boxNote, boxOf, closed, codeOfBox, howLine, isGuess, latest, nextOf, poured, sample, shaken, sinceLine, sizeLine, sizesApart, sizesLine, sizesSaid } from "@/lib/shake";
import { toBook } from "@/lib/shape";
import { add, eat, MOST, pileOf, pullOf, sizeFor, step, type Pile, type Tray } from "@/lib/sticks";
import { bulk, WEEK } from "./fixture.mjs";

const { shown } = vi.hoisted(() => ({ shown: { book: null as unknown } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/lib/genrank", () => ({ giftBook: async () => shown.book, sizesOf: async (b: { dose?: unknown }) => b.dose ?? null, weeksOf: async () => [] }));

const NOW = "2026-12-25";
const said = (...packs: [number, string][]): Dose => ({ read: 12, answers: 11, lines: [], packs: packs.map(([count, ai]) => ({ slug: HEALTH, ai, text: "", count })) });
const chuseok = (over: Partial<Given> = {}): Given => ({ day: "chuseok", date: "2026-09-25", boxes: 3, pack: 50, eaters: 1, ...over });
const flat = (s: string) => s.replace(/\u00a0/g, " ");
const titles = (g: Given) => {
  const b = boxOf(g, null, NOW);
  return [shaken(b, g, NOW), arrived(b, g), poured(b, g, "each", 3), poured(b, g, "one", 3), poured(b, g, "rest", 3)].map((s) => flat(s.title));
};

describe("흔들기 전에 정해 두는 상자", () => {
  test("답에 나온 상자 가운데 오늘 아직 남아 있을 것을, 가장 가까이 지난 명절에 셋이 드렸다고 친다", () => {
    expect(sample(said([30, "Claude"], [50, "ChatGPT"]), NOW)).toEqual(chuseok());
    expect(sample(said([30, "Claude"], [50, "ChatGPT"]), "2026-12-01")).toMatchObject({ pack: 30 });
  });
  test("다 떨어진 뒤면 답에 나온 가장 큰 상자, 답에 크기가 없으면 제조사 상품의 30포", () => {
    expect(sample(said([20, "Grok"]), NOW)).toMatchObject({ pack: 20, boxes: 3 });
    expect(sample(null, NOW)).toMatchObject({ pack: 30 });
  });
  test("백 포가 넘는 묶음은 한 상자로 보지 않는다", () => expect(sample(said([100, "Grok"], [30, "Claude"]), NOW).pack).toBe(30));
  test("지난 명절과 다음 명절은 음력까지 맞춘다. 생신은 적어 두었을 때만 본다", () => {
    expect([latest(null, NOW), latest(null, "2026-06-01"), latest(null, "2026-03-01")]).toEqual([{ day: "chuseok", date: "2026-09-25" }, { day: "parents", date: "2026-05-08" }, { day: "seol", date: "2026-02-17" }]);
    expect(nextOf(null, NOW)).toEqual({ name: "설", date: "2027-02-07", days: 44 });
    expect(nextOf({ kind: "solar", month: 1, day: 3 }, NOW)).toMatchObject({ name: "생신", days: 9 });
    expect(nextOf(null, "2027-02-07")).toMatchObject({ name: "어버이날" });
  });
});

describe("흔들고 나서 하는 말", () => {
  test("추석에 50포씩 셋이면 오늘 59포, 설에 15포, 셋이 또 사면 165포", () => {
    const b = boxOf(chuseok(), null, NOW);
    expect(b).toMatchObject({ all: 150, left: 59, last: "2027-02-21", next: { left: 15 } });
    expect(after(b, chuseok(), "each", 3)).toEqual({ added: 150, total: 165, last: "2027-07-21" });
    expect(titles(chuseok())).toEqual(["아직 59포 남았습니다", "설 아침에도 15포가 남습니다", "165포, 상자가 안 닫힙니다", "한 사람만 사면 상자가 닫힙니다", "홍삼은 이번에 쉬어도 됩니다"]);
    expect(shaken(b, chuseok(), NOW).lead).toBe("추석(9월 25일)에 셋이 50포씩 드렸다면 2월 21일까지 드십니다.");
  });
  test("다 떨어졌으면 아무 소리도 안 나고, 다음 명절까지 며칠이 비는지 말한다", () => {
    const g = chuseok({ boxes: 1, pack: 30 });
    expect(titles(g)).toEqual(["아무 소리도 안 납니다", "설 전에 다 드십니다", "90포, 상자가 안 닫힙니다", "한 사람만 사면 상자가 닫힙니다", "이번엔 다른 선물"]);
    expect(shaken(boxOf(g, null, NOW), g, NOW).lead).toBe("추석(9월 25일)에 30포를 드렸다면 10월 24일에 다 드셨습니다.");
  });
  test("오늘 남았어도 다음 명절 전에 떨어지면 비는 날수를 센다. 두 분이 드시면 두 배로 빨리 준다", () => {
    const g = chuseok({ pack: 40 });
    const b = boxOf(g, null, NOW);
    expect([b.left, b.next!.left, arrived(b, g).lead]).toEqual([29, 0, "1월 22일이 마지막 포이고, 설까지 15일은 홍삼이 없습니다."]);
    const two = chuseok({ pack: 100, eaters: 2 });
    expect(boxOf(two, null, NOW)).toMatchObject({ left: 118, next: { left: 30 } });
    expect(howLine(two)).toContain("두 분이");
  });
  test("마지막 포가 다음 명절 바로 앞날이면 0일이 빈다고 하지 않는다", () => {
    const g: Given = { day: "seol", date: "2027-02-07", boxes: 3, pack: 30, eaters: 1 };
    expect(arrived(boxOf(g, null, "2027-02-10"), g).lead).toBe("바로 앞날인 5월 7일이 마지막 포입니다.");
  });
  test("하나만 사도 넘치면 닫힌다고 하지 않는다", () => {
    const g = chuseok({ date: "2026-12-24", day: "other", boxes: 1, pack: 50 });
    const b = boxOf(g, null, NOW);
    expect(poured(b, g, "one", 2)).toMatchObject({ over: true, title: "한 사람만 사도 55포" });
  });
  test("어떤 집을 골라도 숫자가 깨지지 않는다", () => {
    for (const boxes of [1, 2, 3, 4])
      for (const pack of [10, 30, 50, 100])
        for (const eaters of [1, 2])
          for (const date of ["2026-02-17", "2026-09-25", NOW])
            for (const title of titles(chuseok({ boxes, pack, eaters, date }))) expect(title).not.toMatch(/NaN|undefined|-\d|\b0포/);
  });
  test("상자의 크기를 말한 AI를 적고, 답에 없으면 적지 않는다", () => {
    expect(sizeLine(said([50, "ChatGPT"], [30, "Claude"]))).toBe("30포 상자는 Claude, 50포 상자는 ChatGPT 답에 나온 크기입니다.");
    expect(sizeLine(null)).toBeNull();
  });
});

describe("우리 집 상자를 다시 열었을 때", () => {
  const g = chuseok();
  const seen = (over = {}) => ({ box: codeOfBox(g), date: "2026-12-22", left: 62, ...over });
  test("지난번에 연 날보다 줄어든 포 수를 말한다", () => {
    expect(sinceLine(seen(), g, boxOf(g, null, NOW).left, NOW)).toBe("12월 22일에 열었을 때보다 3포 줄었습니다.");
  });
  test("그사이 다 드셨으면 그렇게 말한다", () => {
    expect(sinceLine(seen({ left: 2 }), g, 0, NOW)).toBe("12월 22일에 열었을 때 남아 있던 2포를 그사이 다 드셨습니다.");
  });
  test("같은 날 다시 열었거나, 상자를 고쳤거나, 처음이면 말하지 않는다", () => {
    expect(sinceLine(seen({ date: NOW }), g, 56, NOW)).toBeNull();
    expect(sinceLine(seen({ box: codeOfBox(chuseok({ boxes: 2 })) }), g, 56, NOW)).toBeNull();
    expect(sinceLine(seen({ left: 56 }), g, 56, NOW)).toBeNull();
    expect(sinceLine(null, g, 56, NOW)).toBeNull();
  });
});

describe("AI가 말한 상자의 크기", () => {
  test("크기마다 오늘 어떻게 되어 있는지 견준다. 같은 명절에 드렸어도 30포면 벌써 다 드셨고 50포면 남아 있다", () => {
    expect(sizesLine(said([30, "Claude"], [50, "ChatGPT"]), chuseok(), NOW)).toBe("50포 상자(ChatGPT)면 2월 21일까지 드시고, 30포 상자(Claude)면 12월 23일에 벌써 다 드셨습니다.");
    expect(flat(shaken(boxOf(chuseok({ pack: 30 }), null, NOW), chuseok({ pack: 30 }), NOW).title)).toBe("아무 소리도 안 납니다");
  });
  test("같은 선물의 마지막 포가 며칠 어긋나는지: 상자 크기 차이 곱하기 상자 수, 두 분이 드시면 절반", () => {
    const two = said([30, "Claude"], [50, "ChatGPT"]);
    expect([sizesApart(two, chuseok(), NOW), sizesApart(two, chuseok({ eaters: 2 }), NOW), sizesApart(said([30, "Claude"]), chuseok(), NOW), sizesApart(null, chuseok(), NOW)]).toEqual([60, 30, 0, 0]);
  });
  test("크기를 하나만 말했거나 말하지 않은 주에는 견주지 않는다. 백 포가 넘는 묶음은 상자로 보지 않는다", () => {
    expect([sizesLine(said([30, "Claude"]), chuseok(), NOW), sizesLine(null, chuseok(), NOW)]).toEqual([null, null]);
    expect(sizesSaid(said([100, "Grok"], [30, "Claude"]))).toEqual([{ count: 30, ais: ["Claude"] }]);
  });
  test("흔들기 전에는 왜 겹치는지부터 말하고, AI 답을 못 받은 주에도 할 일은 같다", () => {
    expect(closed("AI 여섯 곳이 모두 정관장부터 권합니다.").lead).toBe("AI 여섯 곳이 모두 정관장부터 권합니다.\n형제가 또 사기 전에 몇 포 남았는지 들어 보세요.");
    expect(closed(null).lead).toContain("지난번 것이 남았을지 모릅니다.");
  });
});

describe("단톡방에 보내는 상자", () => {
  test("보낸 상자를 열면 그대로 나온다", () => {
    for (const g of [chuseok(), chuseok({ day: "other", date: "2026-12-01", boxes: 1, pack: 100, eaters: 2 })]) expect(boxFrom(codeOfBox(g), NOW)).toEqual(g);
  });
  test("보기로 둔 상자를 보내면 보기라는 표시가 따라간다", () => {
    const code = codeOfBox(chuseok(), true);
    expect([boxFrom(code, NOW), isGuess(code), isGuess(codeOfBox(chuseok()))]).toEqual([chuseok(), true, false]);
  });
  test("앞날이거나, 없는 날이거나, 있을 수 없는 크기면 열지 않는다", () => {
    for (const bad of ["", "#s=", "#s=chuseok.2027-01-01.3.50.1", "#s=chuseok.2026-13-45.3.50.1", "#s=chuseok.2026-09-25.3.31.1", "#s=chuseok.2026-09-25.0.50.1", "#s=chuseok.2026-09-25.5.50.1", "#s=chuseok.2026-09-25.3.50.3", "#s=<b>.2026-09-25.3.50.1"]) expect(boxFrom(bad, NOW)).toBeNull();
  });
  test("보내는 글에는 오늘 남은 포와 다음 명절에 남을 포가 있다", () => {
    const note = (g: Given) => boxNote(boxOf(g, null, NOW), g);
    expect(note(chuseok())).toBe("엄마 댁 홍삼, 오늘 59포 남았고 설 아침에도 15포가 남는대요.\n사기 전에 흔들어 보세요. 추석에 드린 걸로 셌어요.");
    expect(note(chuseok({ pack: 40 }))).toContain("오늘 29포 남았고 1월 22일에 다 드신대요");
    expect(note(chuseok({ boxes: 1 }))).toContain("벌써 다 드셨을 거래요");
  });
  test("보기로 둔 상자를 그대로 보내면 우리 집 일처럼 적지 않는다", () => {
    const note = (g: Given) => boxNote(boxOf(g, null, NOW), g, true);
    expect(note(chuseok())).toBe("추석에 셋이 홍삼을 50포씩 드렸다면 오늘 59포 남았고 설 아침에도 15포가 남는대요.\n우리 집은 어떤지 사기 전에 흔들어 보세요.");
    expect(note(chuseok({ boxes: 1 }))).toContain("추석에 홍삼을 50포 드렸다면 벌써 다 드셨을 거래요.");
  });
});

describe("상자 안의 막대", () => {
  const tray: Tray = { w: 335, h: 380, x0: 32, x1: 303, rim: 130, floor: 352, wall: 14 };
  const random = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const run = (p: Pile, n: number, gx: (i: number) => number = () => 0) => Math.max(...Array.from({ length: n }, (_, i) => step(p, tray, gx(i), 0.16)));
  const outside = (p: Pile) => Array.from({ length: p.n * 2 }, (_, i) => i).filter((i) => p.x[i]! < tray.x0 || p.x[i]! > tray.x1 || p.y[i]! > tray.floor).length;
  const top = (p: Pile) => Math.min(...p.y.subarray(0, p.n * 2));

  test("흔들어도 뚜껑이 닫힌 동안에는 하나도 벽을 뚫고 나가지 않는다", () => {
    for (const [left, all] of [[59, 150], [15, 150], [150, 150], [12, 30]] as const) {
      const p = pileOf(tray, left, all, random());
      expect(run(p, 260, (i) => Math.sin(i / 4) * 1.2)).toBeGreaterThan(0.5);
      expect([p.n, outside(p)]).toEqual([left, 0]);
    }
  });
  test("흔들던 손이 멈추면 꽉 찬 상자도 조용해지고, 흔들 때는 많이 남을수록 여러 곳이 부딪는다", () => {
    const many = [15, 59, 150].map((left) => {
      const p = pileOf(tray, left, 150, random());
      run(p, 240);
      let knocks = 0;
      for (let i = 0; i < 120; i++) knocks += (step(p, tray, Math.sin(i / 4) * 1.2, 0.16), p.knocks);
      for (let i = 0; i < 220; i++) step(p, tray, 0, 0.16, Math.min(1, i / 110));
      let after = 0;
      for (let i = 0; i < 60; i++) after += (step(p, tray, 0, 0.16, 1), p.knocks);
      expect(after).toBeLessThan(knocks * 0.02);
      return knocks;
    });
    expect(many[1]).toBeGreaterThan(many[0]! * 2);
    expect(many[2]).toBeGreaterThan(many[1]! * 2);
  });
  test("처음 드린 만큼이면 거의 꽉 차고, 남은 만큼 낮아진다", () => {
    const high = [150, 59, 15].map((left) => {
      const p = pileOf(tray, left, 150, random());
      run(p, 400);
      return (tray.floor - top(p)) / (tray.floor - tray.rim);
    });
    expect(high[0]).toBeGreaterThan(0.85);
    expect(high[1]).toBeLessThan(0.55);
    expect(high[2]).toBeLessThan(0.2);
  });
  test("빈 상자는 흔들어도 조용하다", () => expect(run(pileOf(tray, 0, 150), 100, () => 1)).toBe(0));
  test("적게 남은 상자는 곧 멈춘다", () => {
    const p = pileOf(tray, 15, 150, random());
    run(p, 60, () => 1);
    run(p, 600);
    expect(p.still).toBeGreaterThan(24);
  });
  test("드시면 맨 위부터 줄고, 뚜껑을 열고 셋이 부으면 테두리 위로 넘친다", () => {
    const p = pileOf(tray, 59, 150, random());
    while (p.n > 15) eat(p);
    p.lid = false;
    for (let i = 0; i < 150; i++) {
      add(p, 167 + 80 * Math.sin(i * 2.4), -20 - (i % 3) * 14, Math.sin(i), 1);
      run(p, 4);
    }
    run(p, 500);
    expect(top(p)).toBeLessThan(tray.rim);
    expect(p.n).toBeGreaterThan(120);
  });
  test("넣을 수 있는 수를 넘기지 않고, 막대는 상자가 커져도 너무 굵어지지 않는다", () => {
    const p = pileOf(tray, 400, 400, random());
    add(p, 100, 100, 0, 1);
    expect(p.n).toBe(MOST);
    expect(sizeFor(tray, 10).r).toBe(8);
  });
  test("휴대폰을 오른쪽으로 기울이면 오른쪽으로 쏠린다. 아이폰은 재는 값의 부호가 반대다", () => {
    expect(pullOf(-5, 8, false)).toEqual({ gx: 5, gy: 8 });
    expect(pullOf(5, -8, true)).toEqual({ gx: 5, gy: 8 });
    expect(pullOf(0, 0.2, false).gy).toBeGreaterThan(3);
  });
  test("휴대폰을 옆으로 눕히거나 거꾸로 들어도 보이는 화면의 아래로 떨어진다", () => {
    // 똑바로 든 휴대폰이 재는 값은 땅의 반대쪽(위)을 가리킨다
    for (const [turn, ax, ay] of [[0, 0, 9.8], [90, 9.8, 0], [180, 0, -9.8], [270, -9.8, 0]] as const) {
      const { gx, gy } = pullOf(ax, ay, false, turn);
      expect([Math.abs(gx), gy]).toEqual([0, 9.8]);
      expect(pullOf(0.1, 0.1, false, turn).gy).toBeGreaterThan(2.8);
    }
  });
});

describe("꾸밈", () => {
  test("글 사이 링크의 투명한 판과, 그 판을 링크 안에 가두는 줄은 모든 화면이 받는 파일에 함께 있다", async () => {
    const { readFileSync } = await import("node:fs");
    const base = readFileSync("app/base.css", "utf8");
    expect(base).toMatch(/:where\(p a, \.why li a\) \{ position: relative/);
    expect(base).toMatch(/p:not\([^)]*\) > a::after.*position: absolute/);
  });
});

describe("첫 화면", () => {
  const text = (html: string) => flat(html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ")).replace(/\s+/g, " ");
  test("받자마자 제목, 상자, 누를 단추가 글자로 있고 그다음이 찾기 칸이다", async () => {
    shown.book = toBook(WEEK, bulk().results);
    const got = text(renderToStaticMarkup(await Home()));
    expect(got).toMatch(/엄마 선물 또 홍삼\? 사기 전에 흔들어 보세요 .*형제가 또 사기 전에.*흔들어 보기 .*사려는 선물이 따로 있나요\?/);
    expect(got).toMatch(/\d+편 가운데 0편/);
    expect(got).toContain("출처: GenRank.com");
    expect(got).toContain("자바스크립트가 꺼져 있어");
  });
  test("앞 주의 답으로 보여 줄 때는 어느 주인지 알린다", async () => {
    shown.book = { ...toBook(WEEK, bulk().results), waiting: true };
    expect(text(renderToStaticMarkup(await Home()))).toContain("12월 20일 주의 답으로 보여 드립니다");
  });
});
