// GenRank.com 질문을 훑어 '선물' 질문을 찾는다. 쓰기: node --env-file=.env.local scripts/find-questions.mjs
const get = async (path, params, again = 2) => {
  const url = new URL(`/api/v2${path}`, process.env.GENRANK_BASE_URL ?? "https://www.genrank.com");
  url.search = new URLSearchParams({ language: "ko", ...params });
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` } });
  if (res.status === 503 && again > 0) {
    await new Promise((done) => setTimeout(done, 1500));
    return get(path, params, again - 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
};

const { categories } = await get("/categories", { q: "선물", limit: "50" });
// 다른 분류 안에 든 분류는 빼고 맨 위만 훑는다
const roots = categories.filter((c) => c.questions > 0 && !categories.some((o) => o.key !== c.key && c.key.startsWith(`${o.key}-`)));
const found = new Map();
for (const { key, questions } of roots)
  for (let offset = 0; offset < questions; offset += 200)
    for (const q of (await get(`/categories/${key}/questions`, { limit: "200", offset: String(offset) })).questions)
      if (q.status === "active" && /선물|효도/.test(q.text)) found.set(q.slug, q.text);
for (const [slug, text] of found) console.log(`${slug}\t${text}`);
