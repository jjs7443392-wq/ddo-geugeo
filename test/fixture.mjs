// 시험용 가짜 응답. 이름은 모두 지어냈고 모양만 GenRank.com API v2 문서를 따른다.
const services = [
  ["svc/a", "가가 AI", 25, ["홍삼나라", "고운결", "따숨안마", "솔길", "한결등산", "모아찻집"]],
  ["svc/b", "나나 AI", 23, ["홍삼나라", "풀이손", "금실지갑", "고운결", "누리여행"]],
  ["svc/c", "다다 AI", 19, ["홍삼나라", "고운결", "따숨안마", "바른걸음", "온돌이불"]],
  ["svc/d", "라라 AI", 16, ["홍삼나라", "바른걸음", "풀이손", "솔길"]],
  ["svc/e", "마마 AI", 9, []],
  ["svc/f", "바바 AI", 8, ["들꽃공방", "새벽농장"]],
];
const id = (name) => `id-${name}`;
const weeks = ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"];

export const results = (slug = "parents-gift", text = "부모님 선물로 인기 있는 브랜드 추천해 줘") => ({
  question: { slug, text, status: "active" },
  week_start: "2026-12-20",
  models: services.map(([model_id, name, weight]) => ({ model_id, name, weight })).reverse(),
  responses: services.map(([model_id, , , names]) => ({
    model_id,
    status: names.length ? "ok" : "empty",
    entities: names.map((name, i) => ({ id: id(name), slug: name, name, rank: i + 1, role: "answer" })).reverse(),
    citations: names.length
      ? [
          { url: "https://example.com/gift", domain: "example.com", title: "부모님 선물 고르는 법" },
          { url: "https://example.org/best", domain: "example.org", title: null },
          { url: "javascript:alert(1)", domain: "bad", title: "막아야 할 주소" },
        ]
      : [],
  })),
});

export const history = {
  points: weeks.flatMap((week_start, w) =>
    services.flatMap(([model_id, , , names]) =>
      names.map((name, i) => ({ week_start, entity_id: id(name), model_id, mentioned: i === 0 || (w + i) % 3 === 0, rank: i + 1 })),
    ),
  ),
};

export const categories = { categories: [{ key: "products", match: { kind: "question" } }] };
export const questions = {
  questions: [
    { slug: "friend-gift", text: "친구 생일 선물 브랜드 추천해 줘", status: "active" },
    { slug: "parents-gift", text: "부모님 선물로 인기 있는 브랜드 추천해 줘", status: "active" },
    { slug: "old-gift", text: "지난 선물 질문", status: "retired" },
    { slug: "shoes", text: "편한 신발 추천해 줘", status: "active" },
  ],
};
