import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../app/api/gift/[slug]/route";
import { giftQuestions } from "../lib/genrank";
import { categories, history, questions, results } from "./fixture.mjs";

const call = (slug: string) => GET(new Request("http://localhost"), { params: Promise.resolve({ slug }) });
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  vi.stubEnv("GENRANK_API_KEY", "grk_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("질문 하나 읽기", () => {
  it("결과와 기록을 합쳐 준다. 키는 헤더로만 보내고 응답에는 없다", async () => {
    const fetched = vi.fn(async (url: URL) => answer(url.pathname.endsWith("/history") ? history : results()));
    vi.stubGlobal("fetch", fetched);
    const res = await call("parents-gift");
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(JSON.parse(text).answers).toHaveLength(5);
    expect(text).not.toContain("grk_test");
    for (const [url] of fetched.mock.calls) {
      expect(url.searchParams.get("language")).toBe("ko");
      expect(url.href).not.toContain("grk_test");
    }
  });
  it("이상한 주소는 GenRank에 묻지 않는다", async () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    expect((await call("../keys")).status).toBe(400);
    expect(fetched).not.toHaveBeenCalled();
  });
  it.each([
    [429, "QUOTA_EXCEEDED", 503],
    [404, "NOT_FOUND", 404],
    [401, "UNAUTHORIZED", 503],
  ])("GenRank가 %i이면 %s를 알려 준다", async (status, code, ours) => {
    vi.stubGlobal("fetch", vi.fn(async () => answer({ error: "x", code }, status)));
    const res = await call("parents-gift");
    expect(res.status).toBe(ours);
    expect(await res.json()).toEqual({ code });
  });
  it("연결이 끊겨도 오류 코드를 준다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("끊김"))));
    expect(await (await call("parents-gift")).json()).toEqual({ code: "UNREACHABLE" });
  });
  it("키가 없으면 부르지 않는다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "");
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    expect(await (await call("parents-gift")).json()).toEqual({ code: "NO_KEY" });
    expect(fetched).not.toHaveBeenCalled();
  });
});

describe("선물 질문 찾기", () => {
  it("쓰는 질문만, 부모님 질문을 맨 앞에 둔다", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: URL) => answer(url.pathname.endsWith("/questions") ? questions : categories)));
    expect((await giftQuestions()).map((q) => q.slug)).toEqual(["parents-gift", "friend-gift"]);
  });
});
