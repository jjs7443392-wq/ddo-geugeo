// 끝난 주를 세어 담아 둔 lib/past.json. 끝난 주의 답은 바뀌지 않아, 다시 받지 않고 이 셈을 쓴다.
// 세는 법을 고쳤거나 새 주를 더할 때는 받아 둔 답(<질문>_<주>.json)이 든 폴더로 다시 만든다:
//   PAST_FROM=<폴더> npx vitest run test/past.test.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { readDose } from "@/lib/dose";
import { sizesOf, weeksOf } from "@/lib/genrank";
import { readLeft } from "@/lib/left";
import saved from "@/lib/past.json";
import { HEALTH, PARENTS } from "@/lib/questions";
import { aiLabel, sound, toQuestion, type RawResults } from "@/lib/shape";
import { sample } from "@/lib/shake";
import { weekOf } from "@/lib/weeks";
import { results } from "./fixture.mjs";

vi.mock("next/cache", () => ({ unstable_cache: (make: unknown) => make }));

const from = process.env.PAST_FROM;
const count = (folder: string) => {
  const raws = readdirSync(folder).filter((f) => f.endsWith(".json") && (f.startsWith(PARENTS) || f.startsWith(HEALTH))).sort()
    .map((f) => JSON.parse(readFileSync(join(folder, f), "utf8")) as RawResults).filter(sound);
  const of = (slug: string) => raws.filter((r) => r.question.slug === slug);
  return {
    weeks: Object.fromEntries(of(PARENTS).map((r) => [r.week_start, weekOf(toQuestion(r), r.week_start, readLeft(r, aiLabel))])),
    packs: Object.fromEntries(of(HEALTH).map((r) => [r.week_start, readDose([r], aiLabel).packs.map((p) => ({ ...p, week: r.week_start }))])),
  };
};

describe("담아 둔 지난 주", () => {
  test.skipIf(!from)("받아 둔 답으로 다시 센다", () => writeFileSync("lib/past.json", `${JSON.stringify(count(from!), null, 1)}\n`));
  test.skipIf(!!from)("주마다 셈이 서로 맞는다", () => {
    const weeks = Object.entries(saved.weeks);
    expect(weeks.length).toBeGreaterThanOrEqual(9);
    for (const [week, w] of weeks) {
      const n = w.known;
      expect(w).toMatchObject({ week, all: (n * (n - 1) * (n - 2)) / 6 });
      expect([w.said.length === n, w.hit <= w.all, w.same <= n, w.left.red <= w.left.read, new Date(week).getUTCDay()]).toEqual([true, true, true, true, 0]);
    }
    for (const [week, packs] of Object.entries(saved.packs)) expect(packs.every((p) => p.week === week && p.slug === HEALTH && p.text.includes(String(p.count)))).toBe(true);
  });

  describe("GenRank.com에 묻지 않고", () => {
    afterEach(() => vi.unstubAllGlobals());
    const asked = () => {
      const fetch = vi.fn(async () => Response.json({ code: "QUOTA" }, { status: 429 }));
      vi.stubGlobal("fetch", fetch);
      return fetch;
    };
    test("담아 둔 주로 아홉 주의 장롱을 채운다", async () => {
      const fetch = asked();
      const last = Object.keys(saved.weeks).sort().at(-1)!;
      const got = await weeksOf(toQuestion(results(PARENTS) as RawResults), last);
      expect([got.length, got.at(-1)!.week, fetch.mock.calls.length]).toEqual([9, last, 0]);
    });
    test("이번 주 상자로 벌써 다 드셨으면, 남아 있을 상자가 나온 앞 주의 답을 담아 둔 데서 찾는다", async () => {
      const fetch = asked();
      const now = "2026-12-27";
      const dose = await sizesOf({ week: now, questions: [], dose: { read: 12, answers: 11, lines: [], packs: [{ slug: HEALTH, ai: "Claude", text: "", count: 30 }] } }, now);
      expect(sample(dose, now)).toMatchObject({ pack: 50, boxes: 3, day: "chuseok" });
      expect(dose!.packs.find((p) => p.count === 50)).toMatchObject({ ai: "ChatGPT", week: "2026-12-20" });
      expect(fetch).not.toHaveBeenCalled();
    });
  });
});
