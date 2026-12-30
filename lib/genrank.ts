import { unstable_cache } from "next/cache";
import { cache } from "react";
import { addDays, today } from "./dates";
import { readDose, type Dose, type Pack } from "./dose";
import { readLeft, type Left } from "./left";
import ended from "./past.json";
import { GIFT_SLUGS, HEALTH, PARENTS } from "./questions";
import { empty, sample } from "./shake";
import { aiLabel, sound, toBook, toQuestion, toTrails, type RawHistory, type RawResults } from "./shape";
import type { Book, Question, Trails } from "./types";
import { weekOf, WEEKS, type Week } from "./weeks";

const BASE = process.env.GENRANK_BASE_URL ?? "https://www.genrank.com";
const HOUR = 3600;
/** 끝난 주를 미리 세어 담아 둔 것(test/past.test.ts가 만든다). 바뀌지 않는 답이라 다시 받지 않는다. 가짜 서버로 볼 때는 쓰지 않는다 */
const SAVED: { weeks: Record<string, Week>; packs: Record<string, Pack[]> } = process.env.GENRANK_BASE_URL ? { weeks: {}, packs: {} } : ended;
/** 한 주의 답은 바뀌지 않는다. 주가 열쇠에 들어가므로 새 주가 나오면 저절로 새로 읽고, 지난주 답은 새 주를 못 읽을 때를 위해 더 둔다. */
const KEEP = HOUR * 24 * 16;
/** 몇 개 빠진 답과 쓸 수 없는 답을 다시 받아 보는 사이. 한 번에 한도 스무 번을 쓴다. */
const HALF_DAY = 43_200_000;
const THREE_HOURS = 10_800_000;
export const TRAIL_WEEKS = 8;

export class GenRankError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`GenRank ${status} ${code}`);
  }
}

type RawRuns = { runs: { week_start: string; status: string }[] };
type RawBulk = { results: RawResults[]; missing?: string[] };

/** 한도를 넘었거나 서버가 멈췄으면 알려 준 시간만큼 다시 부르지 않는다. 그동안은 저장해 둔 답만 쓴다. */
let rest: { until: number; error: GenRankError } | null = null;
function restFor(error: GenRankError, seconds: number): GenRankError {
  const until = Date.now() + seconds * 1000;
  // 먼저 받은 긴 쉬는 시간을 나중에 온 짧은 것이 줄이지 않게 한다
  if (!rest || until > rest.until) rest = { until, error };
  return error;
}

/** Retry-After는 초로도, 날짜로도 온다 */
function waitOf(header: string | null): number {
  const seconds = Number(header) || (Date.parse(header ?? "") - Date.now()) / 1000;
  return seconds > 0 ? Math.min(seconds, 24 * HOUR) : 0;
}

async function read<T>(path: string, params: Record<string, string>, revalidate?: number): Promise<T> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new GenRankError(401, "NO_KEY");
  if (rest && Date.now() < rest.until) throw rest.error;
  const url = new URL(`/api/v2${path}`, BASE);
  url.search = new URLSearchParams({ language: "ko", ...params }).toString();
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(12_000),
    ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
  }).catch(() => {
    throw restFor(new GenRankError(503, "UNREACHABLE"), 5);
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    const error = new GenRankError(res.status, body.code ?? "UNKNOWN");
    if (res.status !== 429 && res.status !== 503) throw error;
    throw restFor(error, waitOf(res.headers.get("retry-after")) || (res.status === 429 ? 60 : 5));
  }
  return res.json() as Promise<T>;
}

/** 끝난 주를 새것부터. 세 시간에 한 번만 묻고, 물을 수 없으면 달력으로 최근 일요일을 짚어 저장해 둔 답을 찾는다. */
async function recentWeeks(): Promise<string[]> {
  try {
    const { runs } = await read<RawRuns>("/runs", { weeks: "3" }, 3 * HOUR);
    const done = [...new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start))].sort().reverse();
    if (done.length) return done.slice(0, 2);
  } catch (error) {
    console.error("끝난 주를 묻지 못함", (error as Error).message);
  }
  const now = today();
  const sunday = addDays(now, -new Date(now).getUTCDay());
  return [0, 1, 2].map((n) => addDays(sunday, -7 * n));
}

/** 이 주소는 늘 가장 새 주의 답을 주고 질문 하나가 한도 한 번이다. 앞 주를 찾느라 같은 답을 거듭 받지 않게 1분 동안 돌려쓴다. */
let latest: { until: number; bulk: Promise<RawBulk> } | null = null;
function latestBulk(): Promise<RawBulk> {
  if (latest && Date.now() < latest.until) return latest.bulk;
  const now = { until: Date.now() + 60_000, bulk: read<RawBulk>("/questions/results", { slugs: GIFT_SLUGS.join(",") }) };
  now.bulk.catch(() => void (now.until = Date.now() + 5_000));
  latest = now;
  return now.bulk;
}

/** 답이 넷에 하나 넘게 빠졌는지 */
const thin = (count: number) => count * 4 > GIFT_SLUGS.length;

/** 쓸 수 없는 답도 그 까닭을 저장한다. 던지면 저장되지 않아 화면을 만들 때마다 다시 부르게 된다. */
type None = { none: "NO_ANSWER" | "INCOMPLETE" };

/**
 * 받아 센 것을 저장해 둔다. 저장 열쇠에는 부르는 함수의 글도 들어가는데, 줄여 쓴 이름이 빌드마다 달라져 새로 올릴 때마다 같은 답을 다시 받게 된다.
 * 글이 늘 같은 함수로 감싸 key만 열쇠가 되게 한다. 그러니 세는 법을 고치면 key의 번호를 올린다.
 */
const keep = <A extends unknown[], T>(make: (...args: A) => Promise<T>, key: string, revalidate: number) =>
  // 같은 주여도 모의 서버에서 받은 답이 실제 질문의 기록으로 남지 않게 한다.
  unstable_cache((...args: A) => make(...args), [key, new URL(BASE).origin], { revalidate });

/** 선물 질문의 그 주 답. turn은 덜 온 답을 다시 받을 때 저장 열쇠를 바꾸려고 둔다. */
const loadBook = keep(
  async (week: string, _turn: number): Promise<Book | None> => {
    const { results, missing = [] } = await latestBulk();
    // 물어본 주와 다른 답은 섞지 않고, 세는 칸이 빠진 답은 받지 못한 것으로 친다
    const mine = results.filter((r) => sound(r) && r.week_start === week);
    const came = new Set(mine.map((r) => r.question.slug));
    const gaps = GIFT_SLUGS.filter((s) => !came.has(s));
    const book = toBook(week, mine.filter((r) => r.question.status !== "retired"), gaps);
    if (book.questions.length === 0) return { none: "NO_ANSWER" };
    // 까닭 없이 많이 빠진 답은 쓰지 않는다
    if (thin(gaps.filter((s) => !missing.includes(s)).length)) return { none: "INCOMPLETE" };
    if (gaps.length) console.error("빠진 질문", gaps.join(", "));
    return book;
  },
  "gift-book-15",
  KEEP,
);

/** 몇 개 빠진 답은 한나절에 한 번, 쓸 수 없는 답은 세 시간에 한 번만 다시 받아 보고 나은 쪽을 쓴다. 앞 주의 답은 이제 오지 않으므로 다시 묻지 않는다. */
async function bookOf(week: string, newest: boolean): Promise<Book> {
  const missing = (b: Book | None) => ("none" in b ? GIFT_SLUGS.length : (b.gaps?.length ?? 0));
  let book = await loadBook(week, 0);
  if (newest && missing(book)) {
    const again = await loadBook(week, Math.floor(Date.now() / ("none" in book ? THREE_HOURS : HALF_DAY))).catch(() => book);
    if (missing(again) < missing(book)) book = again;
  }
  if ("none" in book) throw new GenRankError(book.none === "NO_ANSWER" ? 404 : 502, book.none);
  return book;
}

const loadTrails = keep(
  async (slug: string, week: string): Promise<Trails> =>
    toTrails(await read<RawHistory>(`/questions/${encodeURIComponent(slug)}/history`, { weeks: String(TRAIL_WEEKS) }), week),
  "trails-4",
  KEEP,
);

/** 새 주를 읽지 못했거나 많이 빠졌으면 저장해 둔 앞 주의 답으로 보여 준다. 화면에는 늘 그 주가 적힌다. 앞 주도 없으면 빠진 채로라도 쓴다. */
export const giftBook = cache(async (): Promise<Book> => {
  let first: unknown;
  let part: Book | undefined;
  for (const [i, week] of (await recentWeeks()).entries()) {
    try {
      const got = await bookOf(week, i === 0);
      const book: Book = i === 0 ? got : { ...got, waiting: true };
      if (!thin(book.gaps?.length ?? 0)) return book;
      part ??= book;
    } catch (error) {
      first ??= error;
    }
  }
  if (part) return part;
  throw first;
});

/** 지난 기록은 곁들이는 자료라, 못 읽어도 나머지 화면은 그대로 보여 준다. */
export const trailsOf = cache(async (slug: string, week: string): Promise<Trails | null> => {
  try {
    return await loadTrails(slug, week);
  } catch (error) {
    console.error("지난 기록을 읽지 못함", slug, (error as Error).message);
    return null;
  }
});

/** 지난 한 주의 답. 그 주에 이 질문을 재지 않았으면(404) null */
async function past(slug: string, week: string): Promise<RawResults | null> {
  const raw = await read<RawResults>(`/questions/${encodeURIComponent(slug)}/results`, { week }).catch((error: unknown) => {
    if (error instanceof GenRankError && error.status === 404) return null;
    throw error;
  });
  return raw && sound(raw) && raw.week_start === week ? raw : null;
}

/** 지난 주의 답을 센 것. 세는 법을 고치면 열쇠의 번호를 올려야 옛 셈이 남지 않는다. 한 번 끝난 주는 바뀌지 않으므로 오래 둔다. 그 주에 이 질문을 재지 않았으면(404) 그것도 적어 둔다. */
const loadWeek = keep(
  async (slug: string, week: string): Promise<Week | null> => {
    const raw = await past(slug, week);
    return raw && weekOf(toQuestion(raw), week, readLeft(raw, aiLabel));
  },
  "week-5",
  HOUR * 24 * 120,
);

/**
 * 이 주까지 아홉 주, 오래된 것부터. 이 주는 이미 받은 답(q)에서 센다.
 * 부를 수 있는 횟수는 1분에 열 번, 하루에 백 번이다(2026년 12월 27일에 온 헤더). 담아 둔 주는 그것을 쓰고, 없는 주만 하나씩 받고, 못 받으면 거기까지만 쓴다.
 */
export const weeksOf = cache(async (q: Question, week: string, left?: Left): Promise<Week[]> => {
  const out = [weekOf(q, week, left)].filter((w) => w !== null);
  const { slug } = q;
  for (let i = 1; i < WEEKS; i++) {
    const day = addDays(week, -7 * i);
    try {
      const one = (slug === PARENTS && SAVED.weeks[day]) || (await loadWeek(slug, day));
      if (one) out.unshift(one);
    } catch (error) {
      console.error("지난 주의 답을 읽지 못함", day, (error as Error).message);
      break;
    }
  }
  return out;
});

/** 지난 주의 건강 선물 답에 나온 홍삼 상자. 읽는 법은 이번 주와 같다 */
const loadPacks = keep(
  async (week: string): Promise<Pack[]> => {
    const raw = await past(HEALTH, week);
    return raw ? readDose([raw], aiLabel).packs.map((p) => ({ ...p, week })) : [];
  },
  "packs-2",
  HOUR * 24 * 120,
);
/** 이만큼 앞 주까지 찾아본다 */
const PACK_WEEKS = 4;

/**
 * 흔들어 볼 상자의 크기. 이번 주 답에 작은 상자만 나왔거나 크기가 없어, 셋이 드렸어도 벌써 다 드셨을 때만
 * 아직 남아 있을 상자가 나온 가장 가까운 주를 찾아 더한다. 더한 것에는 그 주를 적어 화면에서 이번 주 답과 섞이지 않게 한다.
 */
export const sizesOf = cache(async (book: Book, now: string): Promise<Dose | null> => {
  const dose = book.dose ?? null;
  if (!empty(sample(dose, now), now)) return dose;
  for (let i = 1; i <= PACK_WEEKS; i++) {
    try {
      const day = addDays(book.week, -7 * i);
      const old = SAVED.packs[day] ?? (await loadPacks(day));
      const more = { ...(dose ?? { read: 0, answers: 0, lines: [] }), packs: [...(dose?.packs ?? []), ...old.filter((p) => !dose?.packs.some((d) => d.count === p.count))] };
      if (!empty(sample(more, now), now)) return more;
    } catch (error) {
      console.error("지난 주의 상자 크기를 읽지 못함", (error as Error).message);
      break;
    }
  }
  return dose;
});
