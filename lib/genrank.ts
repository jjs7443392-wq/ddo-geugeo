import type { Answer, GiftQuestion, GiftWeek, Trail } from "./types";

const BASE = process.env.GENRANK_BASE_URL ?? "https://www.genrank.com";
/** 순위는 일주일에 한 번 바뀐다. 반나절에 한 번만 다시 읽어 한도를 아낀다. */
const HALF_DAY = 60 * 60 * 12;
export const TRAIL_WEEKS = 8;

export class GenRankError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`GenRank ${status} ${code}`);
  }
}

type RawResults = {
  question: { slug: string; text: string };
  week_start: string;
  models: { model_id: string; name: string; weight: number }[];
  responses: {
    model_id: string;
    status: "ok" | "empty" | "failed";
    entities: { id: string; name: string; rank: number }[];
    citations: { url: string; domain: string; title: string | null }[];
  }[];
};
type RawHistory = {
  points: { week_start: string; entity_id: string; model_id: string | null; mentioned: boolean }[];
};
type RawCategories = { categories: { key: string; match?: { kind: string } }[] };
type RawQuestions = { questions: { slug: string; text: string; status: string }[] };

async function read<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new GenRankError(401, "NO_KEY");
  const url = new URL(`/api/v2${path}`, BASE);
  url.search = new URLSearchParams({ language: "ko", ...params }).toString();
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    next: { revalidate: HALF_DAY },
    signal: AbortSignal.timeout(12_000),
  }).catch(() => {
    throw new GenRankError(503, "UNREACHABLE");
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    throw new GenRankError(res.status, body.code ?? "UNKNOWN");
  }
  return res.json() as Promise<T>;
}

/** 질문 글에 '선물'이 들어간 질문을 모은다. */
export async function giftQuestions(): Promise<GiftQuestion[]> {
  const { categories } = await read<RawCategories>("/categories", { q: "선물", limit: "4" });
  const lists = await Promise.all(
    categories.map(({ key }) => read<RawQuestions>(`/categories/${encodeURIComponent(key)}/questions`, { limit: "200" })),
  );
  const found = new Map<string, string>();
  for (const { questions } of lists)
    for (const q of questions) if (q.status === "active" && q.text.includes("선물")) found.set(q.slug, q.text);
  return [...found].map(([slug, text]) => ({ slug, text })).sort((a, b) => parentsFirst(a) - parentsFirst(b));
}

const parentsFirst = (q: GiftQuestion) => (q.text.includes("부모님") ? 0 : 1);

export async function giftWeek(slug: string): Promise<GiftWeek> {
  const path = `/questions/${encodeURIComponent(slug)}`;
  const [results, history] = await Promise.all([
    read<RawResults>(`${path}/results`),
    read<RawHistory>(`${path}/history`, { weeks: String(TRAIL_WEEKS) }),
  ]);
  return toGiftWeek(results, history);
}

export function toGiftWeek(results: RawResults, history: RawHistory): GiftWeek {
  const answers = [...results.models]
    .sort((a, b) => b.weight - a.weight)
    .flatMap((model): Answer[] => {
      const response = results.responses.find((r) => r.model_id === model.model_id);
      if (response?.status !== "ok" || response.entities.length === 0) return [];
      const names = [...response.entities].sort((a, b) => a.rank - b.rank).map(({ id, name }) => ({ id, name }));
      const sources = response.citations
        .filter((c) => /^https?:\/\//.test(c.url))
        .map((c) => ({ url: c.url, domain: c.domain, title: c.title || c.domain }));
      return [{ serviceId: model.model_id, service: model.name, names, sources }];
    });

  const weeks = [...new Set(history.points.map((p) => p.week_start))].sort().slice(-TRAIL_WEEKS);
  const said = new Map<string, Map<string, Set<string>>>();
  for (const p of history.points) {
    if (!p.mentioned || !p.model_id) continue;
    const byWeek = said.get(p.entity_id) ?? new Map<string, Set<string>>();
    byWeek.set(p.week_start, (byWeek.get(p.week_start) ?? new Set()).add(p.model_id));
    said.set(p.entity_id, byWeek);
  }
  const trails: Trail[] = [...said].map(([id, byWeek]) => ({ id, services: weeks.map((w) => byWeek.get(w)?.size ?? 0) }));

  return { slug: results.question.slug, question: results.question.text, week: results.week_start, answers, weeks, trails };
}
