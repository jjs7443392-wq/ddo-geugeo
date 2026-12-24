// 시험용 가짜 응답. 이름은 모두 지어냈고 모양만 GenRank.com API v2 문서를 따른다.
export const WEEK = "2026-12-20";
/** @type {[string, string, number][]} */
const models = [
  ["openai/gpt-x", "GPT X", 25],
  ["serpapi/naver-ai-overview", "Naver AI Briefing", 23],
  ["anthropic/claude-x", "Claude X", 19],
  ["google/gemini-x", "Gemini X", 16],
  ["serpapi/google-ai-overview", "Google AI Overviews", 9],
  ["svc/unknown", "바바 AI", 8],
];
/** @param {string} name */
const id = (name) => `id-${name}`;

/** 질문마다 AI 여섯이 말한 이름. null 은 답이 비어 있던 AI
 * @type {Record<string, [string, (string[] | null)[]]>} */
const ASK = {
  "products-best-general-2": ["부모님 선물로 인기 있는 브랜드 추천해 줘", [["홍삼나라", "고운결", "따숨안마"], ["홍삼나라", "풀이손"], ["홍삼나라", "고운결"], ["홍삼나라", "바른걸음"], ["홍삼나라", "솔길"], ["홍삼나라", "들꽃공방"]]],
  "beauty-best-general-4": ["부모님 선물용 화장품 브랜드 추천해 줘", [["고운결", "달빛물"], ["고운결"], ["고운결", "이슬담"], null, ["달빛물"], ["새벽꽃"]]],
  "plants-best-general-2": ["개업 선물로 좋은 식물 추천해 줘", [["돈나무", "잎새란"], ["돈나무"], ["돈나무"], ["돈나무", "큰잎이"], ["돈나무"], ["돈나무"]]],
  "food-wine-best-wine-gift": ["부모님 선물용 와인 추천해 줘", [["언덕 와인"], ["강가 와인"], ["노을 와인"], ["바람 와인"], ["돌담 와인"], ["언덕 와인 (특별판)"]]],
};
/** @param {string[]} names */
const text = (names) => names.map((n) => `- **${n}** — 받는 분이 두고두고 쓰기 좋아서 찾는 사람이 많아요.`).join("\n");

export const results = (slug = "products-best-general-2") => {
  const [question, answers] = ASK[slug] ?? ["", []];
  return {
    question: { slug, text: question, status: "active" },
    week_start: WEEK,
    models: models.map(([model_id, name, weight]) => ({ model_id, name, weight })).reverse(),
    responses: models.map(([model_id], i) => ({
      model_id,
      status: /** @type {"ok" | "empty"} */ (answers[i] ? "ok" : "empty"),
      response_text: answers[i] ? text(answers[i]) : null,
      entities: (answers[i] ?? []).map((name, k) => ({ id: id(name), slug: name.replaceAll(" ", "-"), name, rank: k + 1, role: "answer" })).reverse(),
      citations: answers[i]
        ? [
            { url: "https://example.com/gift", domain: "example.com", title: "선물 고르는 법" },
            { url: "https://example.org/best", domain: "example.org", title: null },
            { url: "javascript:alert(1)", domain: "bad", title: "막아야 할 주소" },
          ]
        : [],
    })),
  };
};
/** 지난 주의 답. 11월 전에는 재지 않았다
 * @param {string} slug @param {string} week */
export const past = (slug, week) => (week < "2026-11-01" || !ASK[slug] ? null : { ...results(slug), week_start: week });
/** 물어본 질문 가운데 모르는 것은 진짜 서버처럼 missing에 적는다
 * @param {string[]} asked */
export const bulk = (asked = []) => ({ results: Object.keys(ASK).map((slug) => results(slug)), missing: asked.filter((s) => !ASK[s]) });
export const runs = { runs: [{ week_start: "2026-12-27", status: "running" }, { week_start: WEEK, status: "completed" }, { week_start: "2026-12-13", status: "completed" }] };

const weeks = ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", WEEK];
/** 앞의 다섯 주는 AI 여덟, 뒤의 세 주는 여섯 */
export const history = (slug = "products-best-general-2") => {
  const names = [...new Set((ASK[slug]?.[1] ?? []).flatMap((a) => a ?? []))];
  const ids = models.map(([m]) => m);
  return {
    points: weeks.flatMap((week_start, w) =>
      [...ids, ...(w < 5 ? ["old/one", "old/two"] : [])].flatMap((model_id, m) =>
        names.map((name, i) => ({ week_start, entity_id: id(name), model_id, mentioned: i === 0 || (w + m) % (i + 2) === 0, rank: i + 1 })),
      ),
    ),
  };
};
