/** 날짜는 모두 "2027-02-07" 꼴 글자로 다룬다. 시간대 때문에 하루가 밀리지 않게 하려는 것이다. */
export type When =
  | { kind: "solar" | "lunar"; month: number; day: number }
  | { kind: "seol" | "chuseok" | "parents" };

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => iso(Date.parse(date) + n * DAY);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** 한국 시간으로 오늘 */
export const today = (now = Date.now()) => iso(now + 9 * 3_600_000);

const pad = (n: number) => String(n).padStart(2, "0");

let dangi: Intl.DateTimeFormat | null | undefined;
function lunarFormat(): Intl.DateTimeFormat | null {
  if (dangi === undefined) {
    const f = new Intl.DateTimeFormat("en-u-ca-dangi", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" });
    dangi = f.resolvedOptions().calendar === "dangi" ? f : null;
  }
  return dangi;
}
/** 아주 오래된 브라우저에는 음력 달력이 없다. */
export const canLunar = () => lunarFormat() !== null;

/** 음력 날짜가 그해 양력으로 며칠인지. 윤달은 세지 않고, 그 달에 30일이 없으면 마지막 날로 본다. */
export function lunarToSolar(year: number, month: number, day: number): string | null {
  const f = lunarFormat();
  if (!f) return null;
  let last: string | null = null;
  // 음력 m월은 양력으로 m월 20일 앞뒤에 시작한다
  const from = Date.UTC(year, month - 1, 15);
  for (let t = from; t < from + 75 * DAY; t += DAY) {
    const parts = f.formatToParts(t);
    const get = (type: string) => parts.find((p) => p.type === type)?.value;
    if (Number(get("relatedYear")) !== year || get("month") !== String(month)) {
      if (last) break;
      continue;
    }
    last = iso(t);
    if (Number(get("day")) === day) return last;
  }
  return last;
}

/** 고를 수 있는 마지막 날. 음력 한 달은 길어야 30일이다. */
export const lastDay = (kind: "solar" | "lunar", month: number) => (kind === "lunar" ? 30 : new Date(Date.UTC(2024, month, 0)).getUTCDate());

function inYear(when: When, year: number): string | null {
  switch (when.kind) {
    case "seol":
      return lunarToSolar(year, 1, 1);
    case "chuseok":
      return lunarToSolar(year, 8, 15);
    case "parents":
      return `${year}-05-08`;
    case "lunar":
      return lunarToSolar(year, when.month, when.day);
    case "solar": {
      const end = new Date(Date.UTC(year, when.month, 0)).getUTCDate();
      return `${year}-${pad(when.month)}-${pad(Math.min(when.day, end))}`;
    }
  }
}

/** 오늘부터 다가오는 날 n개와, 그날이 몇 년의 것인지(음력 2026년 섣달 생신은 양력 2027년에 온다) */
export function nextYears(when: When, from: string, n = 1): { year: number; date: string }[] {
  const start = Number(from.slice(0, 4));
  const out: { year: number; date: string }[] = [];
  // 음력 섣달 생신은 양력으로 다음 해에 온다
  for (let y = start - 1; out.length < n && y < start + n + 2; y++) {
    const date = inYear(when, y);
    if (date && date >= from) out.push({ year: y, date });
  }
  return out;
}
export const nextDates = (when: When, from: string, n = 1): string[] => nextYears(when, from, n).map((x) => x.date);

export const KIND_NAME: Record<When["kind"], string> = {
  solar: "양력 생신",
  lunar: "음력 생신",
  seol: "설날",
  chuseok: "추석",
  parents: "어버이날",
};

/** 오늘보다 앞선 마지막 그날 */
export function lastDate(when: When, from: string): string | null {
  const start = Number(from.slice(0, 4));
  for (let y = start; y >= start - 2; y--) {
    const date = inYear(when, y);
    if (date && date < from) return date;
  }
  return null;
}
