import { KIND_NAME, type When } from "./dates";
import { whenOf } from "./plan";

/** 끝소리의 받침: 없음, ㄹ, 그 밖. 숫자는 읽는 소리로, 영문 약자는 글자 이름으로, 영문 낱말은 흔히 옮겨 적는 소리로 가늠한다. */
function finalOf(word: string): "" | "ㄹ" | "받침" {
  const last = word.at(-1) ?? "";
  const code = last.charCodeAt(0) - 0xac00;
  const is = (liquid: boolean, any: boolean) => (liquid ? "ㄹ" : any ? "받침" : "");
  if (code >= 0 && code <= 11171) return is(code % 28 === 8, code % 28 > 0);
  if (/\d/.test(last)) return is("178".includes(last), "036".includes(last));
  if (/(^|[^A-Za-z])[A-Z]+$/.test(word)) return is(/[LR]$/.test(word), /[MN]$/.test(word));
  return is(/(l|le)$/i.test(word), /([mn]|ng)$/i.test(word));
}
/** 받침에 따라 토씨를 고른다. ㄹ 받침 뒤에는 "으로"가 아니라 "로"를 쓴다. */
export function josa(word: string, withFinal: string, without: string): string {
  const final = finalOf(word.trim());
  return word + (final && !(final === "ㄹ" && withFinal.startsWith("으로")) ? withFinal : without);
}
/** 여러 이름을 이어 적는다. 넷이 넘으면 앞의 넷만 적고 나머지는 수로 */
export const names = (list: string[]) => list.slice(0, 4).join(", ") + (list.length > 4 ? ` 외 ${list.length - 4}가지` : "");

const KO = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 여섯 곳, 다섯 편처럼 세는 말 앞의 수 */
export const ko = (n: number) => KO[n] ?? String(n);
/** 안마기는 이름만 보고 무엇인지 모르는 사람이 많아 함께 적는다. 홍삼과 영양제는 이름으로 안다. */
export const withKind = (name: string, kinds?: string[]) => (kinds?.[0] === "안마기" && !name.includes("안마") ? `${name}(안마기)` : name);

/** 찜한 것을 빼면 AI가 맨 앞에 둔 이름. 비기면 모두 */
export type Next = { names: string[]; count: number };
/** "AI 두 곳이 풀리오(안마기)를" */
export const aheadOf = ({ names: list, count }: Next) => `AI ${ko(count)} 곳${list.length > 1 ? "씩" : "이"} ${josa(names(list), "을", "를")}`;

export function koreanDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
}
/** 좁은 칸에 적는 날짜: "12.20" */
export const dotDate = (date: string) => koreanDate(date).replace("월 ", ".").replace("일", "");
/** 날짜가 줄 끝에서 "1월"과 "27일"로 갈라지지 않게 붙인다 */
export const whole = (text: string) => text.replace(/월 (?=\d)/g, "월\u00a0");
export function koreanDay(date: string): string {
  return `${koreanDate(date)} ${"일월화수목금토"[new Date(date).getUTCDay()]}요일`;
}

/** 어른은 생신, 아이는 생일 */
export const kindName = (kind: When["kind"], to: string) => (to === "아이" ? KIND_NAME[kind].replace("생신", "생일") : KIND_NAME[kind]);

export const eventName = (to: string, when: When) =>
  when.kind === "solar" || when.kind === "lunar" ? `${to} ${to === "아이" ? "생일" : "생신"}` : `${KIND_NAME[when.kind]} ${to} 선물`;

/** 목록 이름: 날짜가 있으면 "엄마 생신", 없으면 "엄마 선물". 한 번 가는 집에는 날을 붙이지 않는다. */
export function planTitle(plan: { to: string; when: When | null }): string {
  const when = whenOf(plan);
  return when ? eventName(plan.to, when) : `${plan.to} 선물`;
}

export const dday = (days: number) => (days === 0 ? "오늘" : days > 0 ? `${days}일 남음` : `${-days}일 지남`);

/** 선물 화면 주소. 어느 질문을 보다가 골랐는지(q)를 함께 담아야 그 질문의 수와 출처로 보여 준다. */
export const giftPath = (slug: string, q?: string) => (q ? `/q/${encodeURIComponent(q)}/${encodeURIComponent(slug)}` : `/g/${encodeURIComponent(slug)}`);

/** 선물 이름이 미리 적힌 찜 화면 */
export const wantPath = (gift: string) => `/family#want=${encodeURIComponent(gift)}`;

export const genrankQuestion = (slug: string) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
export const genrankName = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ddo-geugeo.vercel.app";
