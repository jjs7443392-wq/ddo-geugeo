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

export function koreanDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
}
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

export const genrankQuestion = (slug: string) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
export const genrankName = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ddo-geugeo.vercel.app";
