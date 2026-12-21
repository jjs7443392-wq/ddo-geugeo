import { describe, expect, it } from "vitest";
import { packFamily, unpackFamily } from "../lib/family";
import { toGiftWeek } from "../lib/genrank";
import { clashes, split, weeksSeen } from "../lib/overlap";
import type { Member } from "../lib/types";
import { josa, koreanDate, whose } from "../lib/words";
import { history, results } from "./fixture.mjs";

const week = toGiftWeek(results() as never, history as never);
const family = (...services: string[]): Member[] => services.map((s, i) => ({ id: i + 1, who: `식구${i + 1}`, serviceId: `svc/${s}` }));

describe("GenRank 응답 옮기기", () => {
  it("가중치 큰 서비스부터, 이름은 답에 나온 순서대로 놓는다", () => {
    expect(week.answers.map((a) => a.service)).toEqual(["가가 AI", "나나 AI", "다다 AI", "라라 AI", "바바 AI"]);
    expect(week.answers[0]?.names.map((n) => n.name).slice(0, 2)).toEqual(["홍삼나라", "고운결"]);
  });
  it("답이 없던 서비스는 뺀다", () => expect(week.answers.some((a) => a.service === "마마 AI")).toBe(false));
  it("웹 주소가 아닌 출처는 버린다", () => expect(week.answers[0]?.sources).toHaveLength(2));
  it("주마다 말한 서비스 수를 센다", () => {
    expect(week.weeks).toHaveLength(8);
    expect(week.trails.find((t) => t.id === "id-홍삼나라")?.services).toEqual(Array(8).fill(4));
    expect(weeksSeen(week, "id-홍삼나라")).toBe(8);
    expect(weeksSeen(week, "없는 이름")).toBeNull();
  });
});

describe("겹치는 이름", () => {
  it("많이 들은 이름이 먼저 온다", () => {
    const list = clashes(week, family("a", "b", "c"));
    expect(list[0]?.name.name).toBe("홍삼나라");
    expect(list[0]?.members).toHaveLength(3);
  });
  it("한 사람만 들은 이름은 겹침이 아니다", () => {
    expect(clashes(week, family("a", "b")).map((c) => c.name.name)).toEqual(["홍삼나라", "고운결"]);
  });
});

describe("나누기", () => {
  it("겹치는 이름이 없으면 겹침 목록이 빈다", () => expect(clashes(week, family("a", "f"))).toEqual([]));
  it("서로 다른 이름을 주고, 혼자 들은 이름을 앞세운다", () => {
    const picks = split(week, family("a", "b", "c"));
    expect(new Set(picks.map((p) => p.name?.id)).size).toBe(3);
    expect(picks.every((p) => p.alone)).toBe(true);
    expect(picks.map((p) => p.name?.name)).toEqual(["솔길", "풀이손", "바른걸음"]);
  });
  it("모두 같은 AI를 써도 서로 다르게 나눈다", () => {
    const picks = split(week, family("d", "d", "d", "d"));
    expect(new Set(picks.map((p) => p.name?.id)).size).toBe(4);
    expect(picks.some((p) => p.alone)).toBe(false);
  });
  it("이름이 모자라면 남는 사람은 비워 둔다", () => {
    const picks = split(week, family("d", "d", "d", "d", "d"));
    expect(picks.filter((p) => p.name === null)).toHaveLength(1);
  });
});

describe("주소와 말", () => {
  it("식구를 주소에 담았다 되돌린다", () => {
    const members = [{ id: 1, who: "나", serviceId: "svc/a" }, { id: 2, who: "형", serviceId: "svc/c" }];
    expect(packFamily(members, week.answers)).toBe("나.가가 AI,형.다다 AI");
    expect(unpackFamily(packFamily(members, week.answers), [...week.answers].reverse())).toEqual(members);
  });
  it("엉뚱한 주소는 무시한다", () => {
    for (const bad of [null, "", "나.없는 AI,형.또 없는 AI", "<b>.가가 AI,나.나나 AI", "나"]) expect(unpackFamily(bad, week.answers)).toBeNull();
  });
  it("토씨와 날짜", () => {
    expect(josa("고운결", "을", "를")).toBe("고운결을");
    expect(josa("홍삼나라", "을", "를")).toBe("홍삼나라를");
    expect(koreanDate("2026-12-20")).toBe("12월 20일");
    expect([whose("나"), whose("누나")]).toEqual(["내", "누나의"]);
  });
});
